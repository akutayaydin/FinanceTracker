import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertTransactionSchema, insertBudgetSchema, insertGoalSchema, transactionFiltersSchema, insertInstitutionSchema, insertAccountSchema, transactions, budgets, accounts, adminCategories } from "@shared/schema";
import { z, ZodError } from "zod";
import { and, count, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";
import { db } from "./db";

// Helper function to get consistent user ID from request (always use OAuth claims.sub)
function getUserId(req: any): string | null {
  return req.user?.claims?.sub || null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication
  await setupAuth(app);

  // Debug endpoint for authentication troubleshooting
  app.get('/api/auth/debug', async (req: any, res) => {
    res.json({
      isAuthenticated: req.isAuthenticated(),
      hasUser: !!req.user,
      sessionID: req.sessionID,
      userAgent: req.get('User-Agent'),
      host: req.get('Host'),
      origin: req.get('Origin'),
      referer: req.get('Referer'),
      cookies: req.headers.cookie ? 'present' : 'missing',
      session: {
        exists: !!req.session,
        passport: req.session?.passport ? 'present' : 'missing'
      }
    });
  });

  // Auth routes
  app.get('/api/auth/user', async (req: any, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        console.log("User auth check failed: Not authenticated or no user");
        return res.status(401).json({ message: "Unauthorized" });
      }

      console.log("User session data:", {
        hasUser: !!req.user,
        userId: getUserId(req),
        hasClaimsub: !!req.user.claims?.sub,
        userKeys: Object.keys(req.user || {})
      });

      // Get user ID consistently using OAuth claims.sub
      const userId = getUserId(req);
      if (userId) {
        const user = await storage.getUser(userId);
        if (user) {
          console.log("Found user by claims sub:", user.id);
          return res.json({
            id: user.id,
            email: user.email,
            name: user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : undefined,
            username: user.username,
            avatar: user.profileImageUrl,
            onboardingCompleted: user.onboardingCompleted,
            onboardingSkipped: user.onboardingSkipped,
            isAdmin: user.isAdmin
          });
        }
      }
      
      console.log("User not found in database");
      return res.status(404).json({ message: "User not found" });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Mark onboarding as completed
  app.post('/api/user/onboarding-complete', isAuthenticated, async (req: any, res) => {
    try {


      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }

      await storage.updateUserOnboarding(userId, true);
      
      console.log(`User ${userId} completed onboarding`);
      res.json({ success: true });
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  // Mark onboarding as skipped (Limited Mode)
  app.post('/api/user/onboarding-skip', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }

      await storage.updateUser(userId, { 
        onboardingSkipped: true 
      });
      
      console.log(`User ${userId} skipped onboarding - entering Limited Mode`);
      res.json({ success: true });
    } catch (error) {
      console.error("Error skipping onboarding:", error);
      res.status(500).json({ message: "Failed to skip onboarding" });
    }
  });
  // Get all transactions with optional filters (protected route)
  app.get("/api/transactions", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }
      
      // Disable all caching to ensure fresh data
      res.set({
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'Surrogate-Control': 'no-store',
      });
      
      const filters = transactionFiltersSchema.parse(req.query);
      const transactions = await storage.getTransactions(userId, filters);
      console.log(`Transactions API: Returning ${transactions.length} transactions for user ${userId}`);
      res.json(transactions);
    } catch (error) {
      console.error("Transaction fetch error:", error);
      res.status(400).json({ message: "Invalid filter parameters" });
    }
  });

  // Create single transaction (protected route)
  app.post("/api/transactions", isAuthenticated, async (req, res) => {
    try {
      console.log("Received transaction data:", JSON.stringify(req.body, null, 2));
      const transaction = insertTransactionSchema.parse(req.body);
      const created = await storage.createTransaction(transaction);
      res.status(201).json(created);
    } catch (error) {
      console.error("Transaction validation error:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ 
          message: "Invalid transaction data", 
          errors: error.errors 
        });
      } else {
        res.status(400).json({ message: "Invalid transaction data" });
      }
    }
  });

  // Create multiple transactions (bulk upload) (protected route)
  app.post("/api/transactions/bulk", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }
      
      const rawTransactions = z.array(z.any()).parse(req.body);
      console.log(`Bulk upload: Processing ${rawTransactions.length} transactions for user ${userId}`);
      
      // Add userId to each transaction before validation
      const transactionsWithUserId = rawTransactions.map(tx => ({
        ...tx,
        userId
      }));
      
      // Now validate with userId included
      const transactions = z.array(insertTransactionSchema).parse(transactionsWithUserId);
      
      const created = await storage.createTransactions(transactions);
      console.log(`Bulk upload: Successfully created ${created.length} transactions for user ${userId}`);
      res.status(201).json(created);
    } catch (error) {
      console.error("Bulk upload validation error:", error);
      if (error instanceof ZodError) {
        res.status(400).json({ 
          message: "Invalid transaction data", 
          errors: error.errors 
        });
      } else {
        res.status(400).json({ message: "Invalid transaction data" });
      }
    }
  });

  // Update transaction (protected route)
  app.patch("/api/transactions/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = insertTransactionSchema.partial().parse(req.body);
      const updated = await storage.updateTransaction(id, updates);
      
      if (!updated) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      res.json(updated);
    } catch (error) {
      res.status(400).json({ message: "Invalid transaction data" });
    }
  });

  // Bulk delete manual entries (protected route) - Must come before :id route
  app.delete("/api/transactions/bulk-delete-manual", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      console.log(`Bulk delete manual entries for user: ${userId}`);
      
      const deletedCount = await storage.deleteManualTransactions(userId);
      console.log(`Deleted ${deletedCount} manual entries for user ${userId}`);
      
      res.status(200).json({ 
        message: "Manual entries deleted successfully", 
        deletedCount 
      });
    } catch (error) {
      console.error("Bulk delete manual entries error:", error);
      res.status(500).json({ message: "Failed to delete manual entries" });
    }
  });

  // Delete transaction (protected route)
  app.delete("/api/transactions/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteTransaction(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete transaction" });
    }
  });

  // Get financial summary (protected route)
  app.get("/api/analytics/summary", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }
      
      const { startDate, endDate } = req.query;
      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;
      
      const summary = await storage.getFinancialSummary(userId, start, end);
      res.json(summary);
    } catch (error) {
      res.status(400).json({ message: "Invalid date parameters" });
    }
  });

  // Get category breakdown (protected route)
  app.get("/api/analytics/categories", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }
      
      const { type } = req.query;
      const transactionType = type === "income" || type === "expense" ? type : undefined;
      
      const breakdown = await storage.getCategoryBreakdown(userId, transactionType);
      res.json(breakdown);
    } catch (error) {
      res.status(500).json({ message: "Failed to get category breakdown" });
    }
  });

  // Get all categories (protected route)
  app.get("/api/categories", isAuthenticated, async (req, res) => {
    try {
      // Updated categories with smart categorization system
      const categories = [
        "Bills & Utilities", "Bills & Insurance", "Bills & Government", 
        "Subscriptions", "Groceries", "Dining & Coffee", "Transportation", 
        "Travel", "Shopping & Retail", "Pharmacy & Health", "Finance & Payments", 
        "Fitness", "Education & Learning", "Hosting/DevOps", "Income", "Other"
      ];
      
      // Return both database categories and new taxonomy categories
      const dbCategories = await storage.getCategories();
      const combinedCategories = Array.from(new Set([...dbCategories.map(c => c.name), ...categories]));
      
      res.json(combinedCategories.map(name => ({ name })));
    } catch (error) {
      res.status(500).json({ message: "Failed to get categories" });
    }
  });

  // Re-categorize existing transactions endpoint
  app.post("/api/transactions/recategorize", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }

      const { TransactionCategorizer } = await import('../shared/categories');
      const categorizer = new TransactionCategorizer();
      
      // Get all user transactions
      const transactions = await storage.getTransactions(userId);
      let updatedCount = 0;
      
      for (const transaction of transactions) {
        // Use rawAmount for categorization logic as it preserves the sign
        const amountForCategorization = transaction.rawAmount ? 
          parseFloat(transaction.rawAmount) : 
          (transaction.type === 'expense' ? -Math.abs(parseFloat(transaction.amount)) : parseFloat(transaction.amount));
          
        const categorization = categorizer.categorize(
          transaction.description,
          amountForCategorization,
          transaction.merchant || undefined
        );

        // Check for specific fixes we want to force
        const isUberLyftFix = transaction.category === 'Tips/Gig' && categorization.category === 'Transport';
        console.log(`Analyzing transaction: "${transaction.description}" | Current: "${transaction.category}" | Suggested: "${categorization.category}" | Confidence: ${categorization.confidence} | Type: ${categorization.type} | Amount: ${amountForCategorization} | UberLyftFix: ${isUberLyftFix}`);

        // Update if:
        // 1. Transaction has no category or generic category, OR
        // 2. New categorization is different from current (for specific fixes), OR  
        // 3. We want to fix specific mismatches (Tips/Gig → Transport > Rideshare)
        const hasGenericCategory = !transaction.category || 
          transaction.category === 'Other' || 
          transaction.category === 'Uncategorized' ||
          transaction.category.startsWith('Food & Dining') || 
          transaction.category.startsWith('Transportation');
        
        const shouldUpdate = hasGenericCategory || isUberLyftFix || (
          categorization.confidence > 0.05 && 
          categorization.category !== transaction.category
        );

        if (shouldUpdate) {
          await storage.updateTransaction(transaction.id, {
            category: categorization.category
          });
          updatedCount++;
          console.log(`✅ Updated: "${transaction.description}" → "${categorization.category}"`);
        } else {
          console.log(`⏭️  Skipped: "${transaction.description}" | shouldUpdate: ${shouldUpdate} | confidence: ${categorization.confidence}`);
        }
      }

      res.json({ 
        success: true, 
        message: `Re-categorized ${updatedCount} transactions`,
        updatedCount 
      });
    } catch (error) {
      console.error('Re-categorization error:', error);
      res.status(500).json({ message: "Failed to re-categorize transactions" });
    }
  });

  // Mark onboarding as completed
  app.post("/api/user/onboarding-complete", isAuthenticated, async (req, res) => {
    try {
      // Use session-based userId like other endpoints
      const userId = (req.session as any).userId;
      if (!userId) {
        return res.status(401).json({ message: "User ID not found in session" });
      }
      console.log(`Attempting to complete onboarding for session user: ${userId}`);
      await storage.updateUserOnboarding(userId, true);
      res.json({ success: true });
    } catch (error) {
      console.error('Onboarding completion error:', error);
      res.status(500).json({ message: "Failed to complete onboarding" });
    }
  });

  // Budget routes
  app.get("/api/budgets", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const budgets = await storage.getBudgets(userId);
      res.json(budgets);
    } catch (error) {
      res.status(500).json({ message: "Failed to get budgets" });
    }
  });

  app.post("/api/budgets", isAuthenticated, async (req, res) => {
    try {
      const budget = insertBudgetSchema.parse(req.body);
      const userId = (req.session as any).userId;
      const created = await storage.createBudget({ ...budget, userId });
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({ 
          message: "Invalid budget data", 
          errors: error.errors 
        });
      } else {
        res.status(400).json({ message: "Invalid budget data" });
      }
    }
  });

  app.patch("/api/budgets/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = insertBudgetSchema.partial().parse(req.body);
      const updated = await storage.updateBudget(id, updates);
      
      if (!updated) {
        return res.status(404).json({ message: "Budget not found" });
      }
      
      res.json(updated);
    } catch (error) {
      res.status(400).json({ message: "Invalid budget data" });
    }
  });

  app.delete("/api/budgets/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteBudget(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Budget not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete budget" });
    }
  });

  // Goal routes
  app.get("/api/goals", async (req, res) => {
    try {
      const goals = await storage.getGoals();
      res.json(goals);
    } catch (error) {
      res.status(500).json({ message: "Failed to get goals" });
    }
  });

  app.post("/api/goals", async (req, res) => {
    try {
      const goal = insertGoalSchema.parse(req.body);
      const created = await storage.createGoal(goal);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({ 
          message: "Invalid goal data", 
          errors: error.errors 
        });
      } else {
        res.status(400).json({ message: "Invalid goal data" });
      }
    }
  });

  app.patch("/api/goals/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = insertGoalSchema.partial().parse(req.body);
      const updated = await storage.updateGoal(id, updates);
      
      if (!updated) {
        return res.status(404).json({ message: "Goal not found" });
      }
      
      res.json(updated);
    } catch (error) {
      res.status(400).json({ message: "Invalid goal data" });
    }
  });

  app.delete("/api/goals/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteGoal(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Goal not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete goal" });
    }
  });

  // Institution routes
  app.get("/api/institutions", async (req, res) => {
    try {
      const institutions = await storage.getInstitutions();
      res.json(institutions);
    } catch (error) {
      res.status(500).json({ message: "Failed to get institutions" });
    }
  });

  app.post("/api/institutions", isAuthenticated, async (req, res) => {
    try {
      const institution = insertInstitutionSchema.parse(req.body);
      const created = await storage.createInstitution(institution);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({ 
          message: "Invalid institution data", 
          errors: error.errors 
        });
      } else {
        res.status(400).json({ message: "Invalid institution data" });
      }
    }
  });

  // Account routes (protected)
  app.get("/api/accounts", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const accounts = await storage.getAccounts(userId);
      res.json(accounts);
    } catch (error) {
      res.status(500).json({ message: "Failed to get accounts" });
    }
  });

  app.post("/api/accounts", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const account = insertAccountSchema.parse({
        ...req.body,
        userId
      });
      const created = await storage.createAccount(account);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({ 
          message: "Invalid account data", 
          errors: error.errors 
        });
      } else {
        res.status(400).json({ message: "Invalid account data" });
      }
    }
  });

  app.patch("/api/accounts/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = insertAccountSchema.partial().parse(req.body);
      const updated = await storage.updateAccount(id, updates);
      
      if (!updated) {
        return res.status(404).json({ message: "Account not found" });
      }
      
      res.json(updated);
    } catch (error) {
      res.status(400).json({ message: "Invalid account data" });
    }
  });

  app.delete("/api/accounts/:id", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteAccount(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Account not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // Account sync route
  app.post("/api/accounts/:id/sync", isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const result = await storage.syncAccount(id);
      res.json(result);
    } catch (error) {
      console.error('Account sync error:', error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to sync account" 
      });
    }
  });

  // Sync all connected accounts
  app.post("/api/accounts/sync-all", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const accounts = await storage.getAccounts(userId);
      const plaidAccounts = accounts.filter(acc => acc.connectionSource === 'plaid' && acc.accessToken);
      
      const syncResults = [];
      for (const account of plaidAccounts) {
        try {
          const result = await storage.syncAccount(account.id);
          syncResults.push({ accountId: account.id, success: true, result });
        } catch (error) {
          console.error(`Failed to sync account ${account.id}:`, error);
          syncResults.push({ accountId: account.id, success: false, error: (error as Error).message });
        }
      }
      
      res.json({ 
        success: true, 
        syncedAccounts: syncResults.length,
        results: syncResults 
      });
    } catch (error) {
      console.error('Bulk sync error:', error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to sync accounts" 
      });
    }
  });

  // Plaid Link Token endpoint
  app.post("/api/plaid/link_token", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const { plaidClient, PLAID_PRODUCTS, PLAID_COUNTRY_CODES } = await import('./plaidClient');
      
      const response = await plaidClient.linkTokenCreate({
        user: { client_user_id: userId },
        client_name: "FinanceTracker",
        products: PLAID_PRODUCTS,
        country_codes: PLAID_COUNTRY_CODES,
        language: 'en',
      });
      
      res.json({ link_token: response.data.link_token });
    } catch (error) {
      console.error('Link token creation error:', error);
      res.status(500).json({ error: "Failed to create link token" });
    }
  });

  // Exchange public token for access token
  app.post("/api/plaid/exchange_public_token", isAuthenticated, async (req, res) => {
    try {
      const { public_token } = req.body;
      const userId = getUserId(req);
      const { plaidClient } = await import('./plaidClient');
      
      const response = await plaidClient.itemPublicTokenExchange({
        public_token,
      });

      const accessToken = response.data.access_token;
      
      // Get account info from Plaid
      const accountsResponse = await plaidClient.accountsGet({
        access_token: accessToken,
      });

      // Store accounts in database
      const createdAccounts = [];
      for (const plaidAccount of accountsResponse.data.accounts) {
        const account = await storage.createAccount({
          userId,
          externalAccountId: plaidAccount.account_id,
          accessToken,
          plaidAccountId: plaidAccount.account_id,
          name: plaidAccount.name,
          officialName: plaidAccount.official_name || plaidAccount.name,
          type: plaidAccount.type,
          subtype: plaidAccount.subtype || null,
          mask: plaidAccount.mask || null,
          currentBalance: plaidAccount.balances.current?.toString() || null,
          availableBalance: plaidAccount.balances.available?.toString() || null,
          connectionSource: 'plaid',
        });
        createdAccounts.push(account);
        
        // Automatically sync transactions for the new account
        try {
          await storage.syncAccount(account.id);
        } catch (syncError) {
          console.error('Failed to sync new account:', syncError);
        }
      }

      res.json({ accounts: createdAccounts });
    } catch (error) {
      console.error('Token exchange error:', error);
      res.status(500).json({ error: "Failed to exchange token" });
    }
  });


  // Sync Digest API endpoints
  app.get("/api/sync/digest", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }

      const { SyncDigestService, EventLogger } = await import("./syncDigest");
      const digest = await SyncDigestService.getSyncDigest(userId);
      await EventLogger.logDigestViewed(userId);
      
      res.json(digest);
    } catch (error) {
      console.error("Error fetching sync digest:", error);
      res.status(500).json({ message: "Failed to fetch sync digest" });
    }
  });

  app.get("/api/sync/apy-opportunities", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }

      const { SyncDigestService, EventLogger } = await import("./syncDigest");
      const opportunities = await SyncDigestService.getApyOpportunities(userId);
      await EventLogger.logTileView(userId, "apy");
      
      res.json(opportunities);
    } catch (error) {
      console.error("Error fetching APY opportunities:", error);
      res.status(500).json({ message: "Failed to fetch APY opportunities" });
    }
  });

  app.get("/api/sync/bills-subscriptions", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }

      const { SyncDigestService, EventLogger } = await import("./syncDigest");
      const billsData = await SyncDigestService.getBillsAndSubscriptions(userId);
      await EventLogger.logTileView(userId, "bills");
      
      res.json(billsData);
    } catch (error) {
      console.error("Error fetching bills and subscriptions:", error);
      res.status(500).json({ message: "Failed to fetch bills and subscriptions" });
    }
  });

  app.post("/api/sync/retry/:institutionId", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const institutionId = req.params.institutionId;
      
      if (!userId) {
        return res.status(401).json({ message: "User ID not found" });
      }

      const { SyncDigestService, EventLogger } = await import("./syncDigest");
      await SyncDigestService.scheduleRetry(userId, institutionId);
      await EventLogger.logEvent({
        userId,
        institutionId,
        eventType: "retry_scheduled",
        success: true,
        eventData: { action: "manual_retry" },
      });
      
      res.json({ message: "Retry scheduled successfully" });
    } catch (error) {
      console.error("Error scheduling retry:", error);
      res.status(500).json({ message: "Failed to schedule retry" });
    }
  });

  app.post("/api/events/tile-click", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      const { tileType } = req.body;
      
      if (!userId || !tileType) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const { EventLogger } = await import("./syncDigest");
      await EventLogger.logTileClick(userId, tileType);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error logging tile click:", error);
      res.status(500).json({ message: "Failed to log tile click" });
    }
  });

  // Admin routes (protected by admin middleware)
  const isAdmin = async (req: any, res: any, next: any) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUser(userId);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }
      
      next();
    } catch (error) {
      res.status(500).json({ message: "Admin check failed" });
    }
  };

  app.get("/api/admin/stats", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to get admin stats" });
    }
  });

  app.get("/api/admin/users", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsersWithStats();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to get users" });
    }
  });

  app.post("/api/admin/users/:userId/reset", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { userId } = req.params;
      await storage.resetUserData(userId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to reset user data" });
    }
  });

  app.patch("/api/admin/users/:userId/admin", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { userId } = req.params;
      const { isAdmin: makeAdmin } = req.body;
      await storage.updateUser(userId, { isAdmin: makeAdmin });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to update admin status" });
    }
  });

  // Enhanced categorization endpoints
  
  // Get admin categories
  app.get("/api/admin/categories", async (req, res) => {
    try {
      const categories = await storage.getAdminCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching admin categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // Create admin category
  app.post("/api/admin/categories", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { adminCategories } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      
      // Check if user is admin
      const user = await storage.getUser(userId);
      if (!user?.isAdmin) {
        return res.status(403).json({ error: "Admin access required" });
      }

      const { name, description, parentId, color = "#3B82F6", ledgerType } = req.body;
      if (!name) {
        return res.status(400).json({ error: "Category name is required" });
      }
      if (!ledgerType) {
        return res.status(400).json({ error: "Ledger type is required" });
      }

      // Get next sort order
      const existingCategories = await db.select().from(adminCategories);
      const nextSortOrder = Math.max(...existingCategories.map(c => c.sortOrder), 0) + 1;

      const [newCategory] = await db
        .insert(adminCategories)
        .values({
          name,
          ledgerType,
          description,
          parentId: parentId || null,
          color,
          sortOrder: nextSortOrder,
          isActive: true,
        })
        .returning();

      res.json(newCategory);
    } catch (error) {
      console.error("Error creating admin category:", error);
      res.status(500).json({ error: "Failed to create category" });
    }
  });

  // Update admin category
  app.patch("/api/admin/categories/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { adminCategories } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      
      // Check if user is admin
      const user = await storage.getUser(userId);
      if (!user?.isAdmin) {
        return res.status(403).json({ error: "Admin access required" });
      }

      const { id } = req.params;
      const updates = req.body;

      const [updatedCategory] = await db
        .update(adminCategories)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(adminCategories.id, id))
        .returning();

      if (!updatedCategory) {
        return res.status(404).json({ error: "Category not found" });
      }

      res.json(updatedCategory);
    } catch (error) {
      console.error("Error updating admin category:", error);
      res.status(500).json({ error: "Failed to update category" });
    }
  });

  // Delete admin category
  app.delete("/api/admin/categories/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { adminCategories } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      
      // Check if user is admin
      const user = await storage.getUser(userId);
      if (!user?.isAdmin) {
        return res.status(403).json({ error: "Admin access required" });
      }

      const { id } = req.params;

      // Check if category has subcategories
      const subcategories = await db
        .select()
        .from(adminCategories)
        .where(eq(adminCategories.parentId, id));

      if (subcategories.length > 0) {
        return res.status(400).json({ 
          error: "Cannot delete category with subcategories. Delete subcategories first." 
        });
      }

      const [deletedCategory] = await db
        .delete(adminCategories)
        .where(eq(adminCategories.id, id))
        .returning();

      if (!deletedCategory) {
        return res.status(404).json({ error: "Category not found" });
      }

      res.json({ success: true, deletedCategory });
    } catch (error) {
      console.error("Error deleting admin category:", error);
      res.status(500).json({ error: "Failed to delete category" });
    }
  });

  // User merchant overrides endpoints
  
  // Get user's merchant overrides
  app.get("/api/user/merchant-overrides", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { userMerchantOverrides, adminCategories } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");

      const overrides = await db
        .select({
          id: userMerchantOverrides.id,
          merchantName: userMerchantOverrides.merchantName,
          adminCategoryId: userMerchantOverrides.adminCategoryId,
          subcategoryName: userMerchantOverrides.subcategoryName,
          createdAt: userMerchantOverrides.createdAt,
          adminCategory: {
            id: adminCategories.id,
            name: adminCategories.name,
            ledgerType: adminCategories.ledgerType,
            color: adminCategories.color,
          }
        })
        .from(userMerchantOverrides)
        .leftJoin(adminCategories, eq(userMerchantOverrides.adminCategoryId, adminCategories.id))
        .where(eq(userMerchantOverrides.userId, userId))
        .orderBy(userMerchantOverrides.createdAt);

      res.json(overrides);
    } catch (error) {
      console.error("Error fetching user merchant overrides:", error);
      res.status(500).json({ error: "Failed to fetch merchant overrides" });
    }
  });

  // Create user merchant override
  app.post("/api/user/merchant-overrides", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { userMerchantOverrides } = await import("@shared/schema");
      const { merchantName, adminCategoryId, subcategoryName } = req.body;

      if (!merchantName || !adminCategoryId) {
        return res.status(400).json({ error: "Merchant name and category are required" });
      }

      const [newOverride] = await db
        .insert(userMerchantOverrides)
        .values({
          userId,
          merchantName: merchantName.trim(),
          adminCategoryId,
          subcategoryName: subcategoryName?.trim() || null,
        })
        .returning();

      res.json(newOverride);
    } catch (error) {
      console.error("Error creating user merchant override:", error);
      res.status(500).json({ error: "Failed to create merchant override" });
    }
  });

  // Update user merchant override
  app.patch("/api/user/merchant-overrides/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { userMerchantOverrides } = await import("@shared/schema");
      const { eq, and } = await import("drizzle-orm");
      const { id } = req.params;
      const updates = req.body;

      const [updatedOverride] = await db
        .update(userMerchantOverrides)
        .set({ ...updates, updatedAt: new Date() })
        .where(and(
          eq(userMerchantOverrides.id, id),
          eq(userMerchantOverrides.userId, userId)
        ))
        .returning();

      if (!updatedOverride) {
        return res.status(404).json({ error: "Merchant override not found" });
      }

      res.json(updatedOverride);
    } catch (error) {
      console.error("Error updating user merchant override:", error);
      res.status(500).json({ error: "Failed to update merchant override" });
    }
  });

  // Delete user merchant override
  app.delete("/api/user/merchant-overrides/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { userMerchantOverrides } = await import("@shared/schema");
      const { eq, and } = await import("drizzle-orm");
      const { id } = req.params;

      const [deletedOverride] = await db
        .delete(userMerchantOverrides)
        .where(and(
          eq(userMerchantOverrides.id, id),
          eq(userMerchantOverrides.userId, userId)
        ))
        .returning();

      if (!deletedOverride) {
        return res.status(404).json({ error: "Merchant override not found" });
      }

      res.json({ success: true, deletedOverride });
    } catch (error) {
      console.error("Error deleting user merchant override:", error);
      res.status(500).json({ error: "Failed to delete merchant override" });
    }
  });

  // Get transactions needing review
  app.get("/api/transactions/review", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { getTransactionsNeedingReview } = await import("./enhancedCategorization");
      const reviewTransactions = await getTransactionsNeedingReview(userId);
      res.json(reviewTransactions);
    } catch (error) {
      console.error("Error getting review transactions:", error);
      res.status(500).json({ error: "Failed to get review transactions" });
    }
  });

  // Apply category fix (creates user override)
  app.post("/api/transactions/apply-category-fix", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { transactionId, adminCategoryId, subcategoryName } = req.body;
      const { applyUserCategoryFix } = await import("./enhancedCategorization");
      
      const result = await applyUserCategoryFix(
        userId,
        transactionId,
        adminCategoryId,
        subcategoryName
      );
      
      res.json(result);
    } catch (error) {
      console.error("Error applying category fix:", error);
      res.status(500).json({ error: "Failed to apply category fix" });
    }
  });

  // Enhanced bulk categorization
  app.post("/api/transactions/bulk-categorize", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { bulkCategorizeUserTransactions } = await import("./enhancedCategorization");
      const result = await bulkCategorizeUserTransactions(userId);
      res.json(result);
    } catch (error) {
      console.error("Bulk categorization error:", error);
      res.status(500).json({ error: "Failed to categorize transactions" });
    }
  });

  // Seed admin categories (admin only)
  app.post("/api/admin/seed-categories", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { seedAdminCategories } = await import("./seedAdminCategories");
      const result = await seedAdminCategories();
      res.json({ success: true, message: "Admin categories seeded successfully", result });
    } catch (error) {
      console.error("Error seeding admin categories:", error);
      res.status(500).json({ error: "Failed to seed admin categories" });
    }
  });

  // Financial tips endpoint
  app.get("/api/financial-tips", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      const { generateFinancialTips } = await import("./financialTipsGenerator");
      const tips = await generateFinancialTips(userId);
      
      res.json(tips);
    } catch (error) {
      console.error("Error generating financial tips:", error);
      res.status(500).json({ error: "Failed to generate financial tips" });
    }
  });

  // Financial health endpoint
  app.get("/api/financial-health", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      // Get user data
      const userTransactions = await db
        .select()
        .from(transactions)
        .where(eq(transactions.userId, userId))
        .orderBy(desc(transactions.date));

      const userBudgets = await db
        .select()
        .from(budgets)
        .where(eq(budgets.userId, userId));

      const userAccounts = await db
        .select()
        .from(accounts)
        .where(eq(accounts.userId, userId));

      // Calculate financial health metrics
      const now = new Date();
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const currentMonthTx = userTransactions.filter(tx => new Date(tx.date) >= currentMonthStart);

      const currentIncome = currentMonthTx
        .filter(tx => tx.type === 'income')
        .reduce((sum, tx) => sum + Math.abs(parseFloat(tx.amount)), 0);

      const currentExpenses = currentMonthTx
        .filter(tx => tx.type === 'expense')
        .reduce((sum, tx) => sum + Math.abs(parseFloat(tx.amount)), 0);

      const netWorth = userAccounts.reduce((sum, account) => sum + parseFloat(account.balance || '0'), 0);
      const cashFlow = currentIncome - currentExpenses;
      const savingsRate = currentIncome > 0 ? (cashFlow / currentIncome) * 100 : 0;

      // Emergency fund calculation
      const monthlyExpenses = currentExpenses || 1000;
      const emergencyFundMonths = monthlyExpenses > 0 ? netWorth / monthlyExpenses : 0;

      // Budget compliance
      const totalBudget = userBudgets.reduce((sum, budget) => sum + parseFloat(budget.limit || '0'), 0);
      const budgetCompliance = totalBudget > 0 ? Math.max(0, Math.min(100, ((totalBudget - currentExpenses) / totalBudget) * 100)) : 100;

      // Calculate individual scores
      const cashFlowScore = cashFlow > 0 ? (cashFlow > currentIncome * 0.2 ? 100 : 70) : 20;
      const savingsScore = savingsRate >= 20 ? 100 : savingsRate >= 10 ? 80 : savingsRate >= 5 ? 60 : 30;
      const emergencyScore = emergencyFundMonths >= 6 ? 100 : emergencyFundMonths >= 3 ? 80 : emergencyFundMonths >= 1 ? 60 : 30;
      const budgetScore = budgetCompliance >= 90 ? 100 : budgetCompliance >= 70 ? 80 : budgetCompliance >= 50 ? 60 : 30;

      const overallScore = Math.round((cashFlowScore + savingsScore + emergencyScore + budgetScore) / 4);

      // Determine grade
      const grade = overallScore >= 90 ? 'A+' : 
                   overallScore >= 80 ? 'A' : 
                   overallScore >= 70 ? 'B' : 
                   overallScore >= 60 ? 'C' : 
                   overallScore >= 50 ? 'D' : 'F';

      // Create detailed factors
      const factors = [
        {
          name: 'Cash Flow',
          status: cashFlow > 0 ? (cashFlow > currentIncome * 0.2 ? 'good' : 'warning') : 'critical',
          message: cashFlow > 0 ? 
            `Positive cash flow of $${cashFlow.toFixed(2)} this month` : 
            `Negative cash flow of $${Math.abs(cashFlow).toFixed(2)} - review expenses`
        },
        {
          name: 'Savings Rate',
          status: savingsRate >= 20 ? 'good' : savingsRate >= 10 ? 'warning' : 'critical',
          message: `Saving ${savingsRate.toFixed(1)}% of income${savingsRate < 20 ? ' - aim for 20%' : ''}`
        },
        {
          name: 'Emergency Fund',
          status: emergencyFundMonths >= 6 ? 'good' : emergencyFundMonths >= 3 ? 'warning' : 'critical',
          message: `${emergencyFundMonths.toFixed(1)} months of expenses covered${emergencyFundMonths < 6 ? ' - build to 6 months' : ''}`
        },
        {
          name: 'Budget Adherence',
          status: budgetCompliance >= 90 ? 'good' : budgetCompliance >= 70 ? 'warning' : 'critical',
          message: `${budgetCompliance.toFixed(1)}% budget compliance${budgetCompliance < 90 ? ' - track spending more closely' : ''}`
        }
      ];

      res.json({
        score: overallScore,
        grade,
        factors
      });
    } catch (error) {
      console.error("Error calculating financial health:", error);
      res.status(500).json({ error: "Failed to calculate financial health" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
