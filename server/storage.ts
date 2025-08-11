import { db } from "./db";
import { transactions, budgets, goals, users, categories, institutions, accounts, subscriptionPlans } from "@shared/schema";
import { eq, and, gte, lte, like, or } from "drizzle-orm";
import { sql } from "drizzle-orm";
import type { 
  User, InsertUser, UpsertUser, Transaction, InsertTransaction, Category, InsertCategory, 
  Budget, InsertBudget, Goal, InsertGoal, TransactionFilters, Institution, InsertInstitution,
  Account, InsertAccount
} from "@shared/schema";
import { defaultCategories } from "../client/src/lib/transaction-classifier";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(userId: string, updates: Partial<InsertUser>): Promise<User>;
  updateUserOnboarding(userId: string, completed: boolean): Promise<User>;
  updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User>;
  updateUserSubscription(userId: string, subscriptionData: Partial<Pick<User, 'subscriptionStatus' | 'subscriptionPlan' | 'subscriptionEndsAt' | 'trialEndsAt'>>): Promise<User>;
  
  // Admin methods
  getAdminStats(): Promise<{
    totalUsers: number;
    totalTransactions: number;
    totalBudgets: number;
    totalAccounts: number;
    newUsersThisWeek: number;
    avgTransactionsPerUser: number;
  }>;
  getAllUsersWithStats(): Promise<Array<User & {
    transactionCount: number;
    budgetCount: number;
    accountCount: number;
  }>>;
  resetUserData(userId: string): Promise<void>;

  // Transaction methods
  getTransactions(userId?: string, filters?: TransactionFilters): Promise<Transaction[]>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  createTransactions(transactions: InsertTransaction[]): Promise<Transaction[]>;
  updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined>;
  deleteTransaction(id: string): Promise<boolean>;
  deleteManualTransactions(userId: string): Promise<number>;

  // Category methods
  getCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;

  // Budget methods
  getBudgets(userId?: string): Promise<Budget[]>;
  getBudget(id: string): Promise<Budget | undefined>;
  createBudget(budget: InsertBudget): Promise<Budget>;
  updateBudget(id: string, budget: Partial<InsertBudget>): Promise<Budget | undefined>;
  deleteBudget(id: string): Promise<boolean>;

  // Goal methods
  getGoals(userId?: string): Promise<Goal[]>;
  getGoal(id: string): Promise<Goal | undefined>;
  createGoal(goal: InsertGoal): Promise<Goal>;
  updateGoal(id: string, goal: Partial<InsertGoal>): Promise<Goal | undefined>;
  deleteGoal(id: string): Promise<boolean>;

  // Institution methods
  getInstitutions(): Promise<Institution[]>;
  getInstitution(id: string): Promise<Institution | undefined>;
  createInstitution(institution: InsertInstitution): Promise<Institution>;
  updateInstitution(id: string, institution: Partial<InsertInstitution>): Promise<Institution | undefined>;

  // Account methods
  getAccounts(userId?: string): Promise<Account[]>;
  getAccount(id: string): Promise<Account | undefined>;
  createAccount(account: InsertAccount): Promise<Account>;
  updateAccount(id: string, account: Partial<InsertAccount>): Promise<Account | undefined>;
  deleteAccount(id: string): Promise<boolean>;
  syncAccount(accountId: string): Promise<{ success: boolean; message: string }>;

  // Analytics methods
  getFinancialSummary(userId?: string, startDate?: Date, endDate?: Date): Promise<{
    totalIncome: number;
    totalExpenses: number;
    netSavings: number;
    transactionCount: number;
  }>;
  
  getCategoryBreakdown(userId?: string, type?: "income" | "expense"): Promise<{
    category: string;
    amount: number;
    count: number;
  }[]>;

  // Database initialization
  initializeDefaultCategories(): Promise<void>;
  
  // Subscription methods
  getSubscriptionPlans(): Promise<any[]>;
  getSubscriptionPlan(id: string): Promise<any | undefined>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    // Initialize default categories when storage is created
    this.initializeDefaultCategories().catch(console.error);
  }

  async initializeDefaultCategories(): Promise<void> {
    try {
      // Check if categories already exist
      const existingCategories = await db.select().from(categories).limit(1);
      if (existingCategories.length > 0) return;

      // Insert default categories
      const categoriesToInsert = defaultCategories.map(cat => ({
        name: cat.name,
        ledgerType: cat.ledgerType,
        color: cat.color,
        isDefault: "true",
        userId: null, // System categories
      }));

      await db.insert(categories).values(categoriesToInsert);
    } catch (error) {
      console.error("Error initializing default categories:", error);
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.username,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(userId: string, updates: Partial<InsertUser>): Promise<User> {
    console.log(`Updating user ${userId} with:`, updates);
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    console.log(`Updated user:`, user);
    return user;
  }

  async updateUserOnboarding(userId: string, completed: boolean): Promise<User> {
    console.log(`Updating onboarding status for user ${userId} to ${completed}`);
    const [user] = await db
      .update(users)
      .set({ 
        onboardingCompleted: completed, 
        onboardingSkipped: completed ? false : undefined,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    console.log(`Updated user onboarding:`, user);
    return user;
  }

  async getTransactions(userId?: string, filters?: TransactionFilters): Promise<Transaction[]> {
    const conditions = [];

    if (userId) {
      conditions.push(eq(transactions.userId, userId));
    }

    if (filters?.startDate) {
      conditions.push(gte(transactions.date, new Date(filters.startDate)));
    }

    if (filters?.endDate) {
      conditions.push(lte(transactions.date, new Date(filters.endDate)));
    }

    if (filters?.category) {
      conditions.push(eq(transactions.category, filters.category));
    }

    if (filters?.type) {
      conditions.push(eq(transactions.type, filters.type));
    }

    if (filters?.search) {
      conditions.push(
        or(
          like(transactions.description, `%${filters.search}%`),
          like(transactions.category, `%${filters.search}%`)
        )
      );
    }

    const whereCondition = conditions.length > 0 ? and(...conditions) : undefined;

    const results = await db
      .select()
      .from(transactions)
      .where(whereCondition)
      .orderBy(sql`${transactions.date} DESC`);
    
    return results;
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
    return transaction || undefined;
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    // Auto-categorize if category is not provided or is generic
    if (!transaction.category || transaction.category === 'Other' || transaction.category === 'Uncategorized') {
      try {
        const { TransactionCategorizer } = await import('../shared/categories');
        const categorizer = new TransactionCategorizer();
        const categorization = categorizer.categorize(
          transaction.description,
          parseFloat(transaction.amount),
          transaction.merchant
        );
        transaction.category = categorization.category;
      } catch (error) {
        console.error('Auto-categorization failed:', error);
        transaction.category = transaction.category || 'Other';
      }
    }

    const [newTransaction] = await db
      .insert(transactions)
      .values({
        ...transaction,
        rawAmount: transaction.rawAmount?.toString() || transaction.amount,
        amount: transaction.amount,
      })
      .returning();
    return newTransaction;
  }

  async createTransactions(transactionList: InsertTransaction[]): Promise<Transaction[]> {
    // Auto-categorize transactions
    const { TransactionCategorizer } = await import('../shared/categories');
    const categorizer = new TransactionCategorizer();
    
    const insertData = transactionList.map(transaction => {
      // Auto-categorize if category is not provided or is generic
      if (!transaction.category || transaction.category === 'Other' || transaction.category === 'Uncategorized') {
        try {
          const categorization = categorizer.categorize(
            transaction.description,
            parseFloat(transaction.amount),
            transaction.merchant
          );
          transaction.category = categorization.category;
        } catch (error) {
          console.error('Auto-categorization failed for transaction:', transaction.description, error);
          transaction.category = transaction.category || 'Other';
        }
      }

      return {
        ...transaction,
        rawAmount: transaction.rawAmount?.toString() || transaction.amount,
        amount: transaction.amount,
      };
    });

    const newTransactions = await db
      .insert(transactions)
      .values(insertData)
      .returning();
    return newTransactions;
  }

  async updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined> {
    const [updated] = await db
      .update(transactions)
      .set({
        ...transaction,
        rawAmount: transaction.rawAmount?.toString() || transaction.amount || undefined,
        amount: transaction.amount || undefined,
      })
      .where(eq(transactions.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTransaction(id: string): Promise<boolean> {
    const result = await db.delete(transactions).where(eq(transactions.id, id));
    return (result.rowCount || 0) > 0;
  }

  async deleteManualTransactions(userId: string): Promise<number> {
    // Delete transactions that don't have a source or have source as 'manual'
    const result = await db
      .delete(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          or(
            eq(transactions.source, 'manual'),
            sql`${transactions.source} IS NULL`
          )
        )
      );
    
    return result.rowCount || 0;
  }

  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async getFinancialSummary(userId?: string, startDate?: Date, endDate?: Date): Promise<{
    totalIncome: number;
    totalExpenses: number;
    netSavings: number;
    transactionCount: number;
  }> {
    const filters: TransactionFilters = {};
    if (startDate) filters.startDate = startDate.toISOString();
    if (endDate) filters.endDate = endDate.toISOString();

    const transactionList = await this.getTransactions(userId, filters);

    const income = transactionList
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const expenses = transactionList
      .filter(t => t.type === "expense")
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    return {
      totalIncome: income,
      totalExpenses: expenses,
      netSavings: income - expenses,
      transactionCount: transactionList.length,
    };
  }

  async getCategoryBreakdown(userId?: string, type?: "income" | "expense"): Promise<{
    category: string;
    amount: number;
    count: number;
  }[]> {
    const filters: TransactionFilters = {};
    if (type) filters.type = type;

    const transactionList = await this.getTransactions(userId, filters);
    const breakdown = new Map<string, { amount: number; count: number }>();

    transactionList.forEach(transaction => {
      const category = transaction.category;
      const existing = breakdown.get(category) || { amount: 0, count: 0 };
      breakdown.set(category, {
        amount: existing.amount + parseFloat(transaction.amount),
        count: existing.count + 1,
      });
    });

    return Array.from(breakdown.entries()).map(([category, data]) => ({
      category,
      ...data,
    }));
  }

  async getBudgets(userId?: string): Promise<Budget[]> {
    if (userId) {
      return await db.select().from(budgets).where(eq(budgets.userId, userId));
    }
    return await db.select().from(budgets);
  }

  async getBudget(id: string): Promise<Budget | undefined> {
    const [budget] = await db.select().from(budgets).where(eq(budgets.id, id));
    return budget || undefined;
  }

  async createBudget(budget: InsertBudget): Promise<Budget> {
    const [newBudget] = await db.insert(budgets).values(budget).returning();
    return newBudget;
  }

  async updateBudget(id: string, budget: Partial<InsertBudget>): Promise<Budget | undefined> {
    const [updated] = await db
      .update(budgets)
      .set(budget)
      .where(eq(budgets.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteBudget(id: string): Promise<boolean> {
    const result = await db.delete(budgets).where(eq(budgets.id, id));
    return (result.rowCount || 0) > 0;
  }

  async getGoals(userId?: string): Promise<Goal[]> {
    if (userId) {
      return await db.select().from(goals).where(eq(goals.userId, userId));
    }
    return await db.select().from(goals);
  }

  async getGoal(id: string): Promise<Goal | undefined> {
    const [goal] = await db.select().from(goals).where(eq(goals.id, id));
    return goal || undefined;
  }

  async createGoal(goal: InsertGoal): Promise<Goal> {
    const [newGoal] = await db.insert(goals).values(goal).returning();
    return newGoal;
  }

  async updateGoal(id: string, goal: Partial<InsertGoal>): Promise<Goal | undefined> {
    const [updated] = await db
      .update(goals)
      .set(goal)
      .where(eq(goals.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteGoal(id: string): Promise<boolean> {
    const result = await db.delete(goals).where(eq(goals.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Institution methods
  async getInstitutions(): Promise<Institution[]> {
    return await db.select().from(institutions);
  }

  async getInstitution(id: string): Promise<Institution | undefined> {
    const [institution] = await db.select().from(institutions).where(eq(institutions.id, id));
    return institution || undefined;
  }

  async createInstitution(institution: InsertInstitution): Promise<Institution> {
    const [newInstitution] = await db.insert(institutions).values(institution).returning();
    return newInstitution;
  }

  async updateInstitution(id: string, institution: Partial<InsertInstitution>): Promise<Institution | undefined> {
    const [updated] = await db
      .update(institutions)
      .set(institution)
      .where(eq(institutions.id, id))
      .returning();
    return updated || undefined;
  }

  // Account methods
  async getAccounts(userId?: string): Promise<Account[]> {
    if (userId) {
      return await db.select().from(accounts).where(eq(accounts.userId, userId));
    }
    return await db.select().from(accounts);
  }

  async getAccount(id: string): Promise<Account | undefined> {
    const [account] = await db.select().from(accounts).where(eq(accounts.id, id));
    return account || undefined;
  }

  async createAccount(account: InsertAccount): Promise<Account> {
    const [newAccount] = await db.insert(accounts).values(account).returning();
    return newAccount;
  }

  async updateAccount(id: string, account: Partial<InsertAccount>): Promise<Account | undefined> {
    const [updated] = await db
      .update(accounts)
      .set({
        ...account,
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteAccount(id: string): Promise<boolean> {
    const result = await db.delete(accounts).where(eq(accounts.id, id));
    return (result.rowCount || 0) > 0;
  }

  async syncAccount(accountId: string): Promise<{ success: boolean; message: string }> {
    try {
      const account = await this.getAccount(accountId);
      if (!account) {
        return { success: false, message: "Account not found" };
      }

      // If account has no access token, it's manually created
      if (!account.accessToken) {
        await this.updateAccount(accountId, { lastSyncAt: new Date() });
        return { success: true, message: "Manual account updated" };
      }

      // Sync with Plaid API
      const { plaidClient } = await import('./plaidClient');
      
      // Get account balances
      const balanceResponse = await plaidClient.accountsBalanceGet({
        access_token: account.accessToken,
      });

      if (balanceResponse.data.accounts.length > 0) {
        const plaidAccount = balanceResponse.data.accounts[0];
        const balance = plaidAccount.balances.current || plaidAccount.balances.available;
        
        await this.updateAccount(accountId, {
          currentBalance: balance?.toString() || null,
          lastSyncAt: new Date(),
        });

        // Sync recent transactions
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const transactionsResponse = await plaidClient.transactionsGet({
          access_token: account.accessToken,
          start_date: thirtyDaysAgo.toISOString().split('T')[0],
          end_date: new Date().toISOString().split('T')[0],
        });

        // Store new transactions with automatic categorization
        const { TransactionCategorizer } = await import('../shared/categories');
        const categorizer = new TransactionCategorizer();
        
        for (const plaidTx of transactionsResponse.data.transactions) {
          const existingTx = await this.getTransactionByExternalId(plaidTx.transaction_id);
          
          if (!existingTx) {
            // Auto-categorize the transaction
            const categorization = categorizer.categorize(
              plaidTx.name,
              -plaidTx.amount, // Convert to our amount format
              plaidTx.merchant_name || undefined
            );
            
            await this.createTransaction({
              userId: account.userId,
              accountId: accountId,
              externalTransactionId: plaidTx.transaction_id,
              rawAmount: (-plaidTx.amount).toString(), // Plaid uses negative for outgoing
              amount: Math.abs(plaidTx.amount).toString(),
              description: plaidTx.name,
              merchant: plaidTx.merchant_name || undefined,
              category: categorization.category,
              type: plaidTx.amount > 0 ? 'expense' : 'income',
              date: new Date(plaidTx.date),
              source: 'plaid',
            });
          }
        }

        return { 
          success: true, 
          message: `Synced ${transactionsResponse.data.transactions.length} transactions` 
        };
      }
      
      return { success: false, message: "No account data found" };
    } catch (error) {
      console.error('Plaid sync error:', error);
      return { 
        success: false, 
        message: `Sync failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }

  async getTransactionByExternalId(externalId: string): Promise<Transaction | undefined> {
    const [transaction] = await db
      .select()
      .from(transactions)
      .where(eq(transactions.externalTransactionId, externalId));
    return transaction || undefined;
  }
  // Admin methods implementation
  async getAdminStats(): Promise<{
    totalUsers: number;
    totalTransactions: number;
    totalBudgets: number;
    totalAccounts: number;
    newUsersThisWeek: number;
    avgTransactionsPerUser: number;
  }> {
    try {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const usersResult = await db.execute(sql`SELECT COUNT(*) as total FROM users`);
      const newUsersResult = await db.execute(sql`
        SELECT COUNT(*) as count FROM users 
        WHERE created_at >= ${weekAgo.toISOString()}
      `);
      const transactionsResult = await db.execute(sql`SELECT COUNT(*) as total FROM transactions`);
      const budgetsResult = await db.execute(sql`SELECT COUNT(*) as total FROM budgets`);
      const accountsResult = await db.execute(sql`SELECT COUNT(*) as total FROM accounts`);
      
      const totalUsers = Number((usersResult.rows[0] as any)?.total) || 0;
      const totalTransactions = Number((transactionsResult.rows[0] as any)?.total) || 0;
      const avgTransactionsPerUser = totalUsers > 0 ? Math.round(totalTransactions / totalUsers) : 0;
      
      return {
        totalUsers,
        totalTransactions,
        totalBudgets: Number((budgetsResult.rows[0] as any)?.total) || 0,
        totalAccounts: Number((accountsResult.rows[0] as any)?.total) || 0,
        newUsersThisWeek: Number((newUsersResult.rows[0] as any)?.count) || 0,
        avgTransactionsPerUser,
      };
    } catch (error) {
      console.error("Error getting admin stats:", error);
      throw error;
    }
  }

  async getAllUsersWithStats(): Promise<Array<User & {
    transactionCount: number;
    budgetCount: number;
    accountCount: number;
  }>> {
    try {
      const allUsers = await db.select().from(users);
      const usersWithStats = [];
      
      for (const user of allUsers) {
        const transactionCountResult = await db.execute(sql`
          SELECT COUNT(*) as count FROM transactions WHERE user_id = ${user.id}
        `);
        const budgetCountResult = await db.execute(sql`
          SELECT COUNT(*) as count FROM budgets WHERE user_id = ${user.id}
        `);
        const accountCountResult = await db.execute(sql`
          SELECT COUNT(*) as count FROM accounts WHERE user_id = ${user.id}
        `);
        
        usersWithStats.push({
          ...user,
          transactionCount: Number((transactionCountResult.rows[0] as any)?.count) || 0,
          budgetCount: Number((budgetCountResult.rows[0] as any)?.count) || 0,
          accountCount: Number((accountCountResult.rows[0] as any)?.count) || 0,
        });
      }
      
      return usersWithStats;
    } catch (error) {
      console.error("Error getting users with stats:", error);
      throw error;
    }
  }

  async resetUserData(userId: string): Promise<void> {
    // Delete user's data but keep the user account
    await db.delete(transactions).where(eq(transactions.userId, userId));
    await db.delete(budgets).where(eq(budgets.userId, userId));
    await db.delete(goals).where(eq(goals.userId, userId));
    await db.delete(accounts).where(eq(accounts.userId, userId));
    
    // Reset onboarding status
    await db.update(users)
      .set({ 
        onboardingCompleted: false, 
        onboardingSkipped: false,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        stripeCustomerId,
        stripeSubscriptionId,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    
    if (!user) {
      throw new Error("User not found");
    }
    
    return user;
  }

  async updateUserSubscription(userId: string, subscriptionData: Partial<Pick<User, 'subscriptionStatus' | 'subscriptionPlan' | 'subscriptionEndsAt' | 'trialEndsAt'>>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        ...subscriptionData,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning();
    
    if (!user) {
      throw new Error("User not found");
    }
    
    return user;
  }

  async getSubscriptionPlans(): Promise<any[]> {
    return await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.isActive, true))
      .orderBy(subscriptionPlans.sortOrder);
  }

  async getSubscriptionPlan(id: string): Promise<any | undefined> {
    const [plan] = await db
      .select()
      .from(subscriptionPlans)
      .where(and(eq(subscriptionPlans.id, id), eq(subscriptionPlans.isActive, true)));
    
    return plan || undefined;
  }
}

export const storage = new DatabaseStorage();

// Extend storage interface for admin categories
storage.getAdminCategories = async function() {
  const { adminCategories } = await import("@shared/schema");
  const { eq } = await import("drizzle-orm");
  
  return await db
    .select()
    .from(adminCategories)
    .where(eq(adminCategories.isActive, true))
    .orderBy(adminCategories.sortOrder);
};