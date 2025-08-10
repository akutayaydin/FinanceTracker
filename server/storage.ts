import { db } from "./db";
import { transactions, budgets, goals, users, categories, institutions, accounts } from "@shared/schema";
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

  // Transaction methods
  getTransactions(userId?: string, filters?: TransactionFilters): Promise<Transaction[]>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  createTransactions(transactions: InsertTransaction[]): Promise<Transaction[]>;
  updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined>;
  deleteTransaction(id: string): Promise<boolean>;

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

  async getTransactions(userId?: string, filters?: TransactionFilters): Promise<Transaction[]> {
    let query = db.select().from(transactions);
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

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query.orderBy(sql`${transactions.date} DESC`);
    return results;
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
    return transaction || undefined;
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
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
    const insertData = transactionList.map(transaction => ({
      ...transaction,
      rawAmount: transaction.rawAmount?.toString() || transaction.amount,
      amount: transaction.amount,
    }));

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
    // TODO: Implement actual API sync with Plaid/Teller
    // For now, just update the lastSyncAt timestamp
    const updated = await this.updateAccount(accountId, {
      lastSyncAt: new Date(),
    });
    
    if (updated) {
      return { success: true, message: "Account sync completed successfully" };
    } else {
      return { success: false, message: "Account not found or sync failed" };
    }
  }
}

export const storage = new DatabaseStorage();