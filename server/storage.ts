import { type User, type InsertUser, type Transaction, type InsertTransaction, type Category, type InsertCategory, type TransactionFilters } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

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
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private transactions: Map<string, Transaction>;
  private categories: Map<string, Category>;

  constructor() {
    this.users = new Map();
    this.transactions = new Map();
    this.categories = new Map();
    this.initializeDefaultCategories();
  }

  private initializeDefaultCategories() {
    const defaultCategories: InsertCategory[] = [
      { name: "Food & Dining", color: "#3b82f6", type: "expense" },
      { name: "Transportation", color: "#8b5cf6", type: "expense" },
      { name: "Utilities", color: "#f59e0b", type: "expense" },
      { name: "Entertainment", color: "#ef4444", type: "expense" },
      { name: "Healthcare", color: "#06b6d4", type: "expense" },
      { name: "Shopping", color: "#ec4899", type: "expense" },
      { name: "Salary", color: "#10b981", type: "income" },
      { name: "Freelance", color: "#84cc16", type: "income" },
      { name: "Investment", color: "#6366f1", type: "income" },
    ];

    defaultCategories.forEach(cat => {
      const id = randomUUID();
      this.categories.set(id, { ...cat, id });
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getTransactions(userId?: string, filters?: TransactionFilters): Promise<Transaction[]> {
    let transactions = Array.from(this.transactions.values());

    if (userId) {
      transactions = transactions.filter(t => t.userId === userId);
    }

    if (filters?.startDate) {
      const startDate = new Date(filters.startDate);
      transactions = transactions.filter(t => new Date(t.date) >= startDate);
    }

    if (filters?.endDate) {
      const endDate = new Date(filters.endDate);
      transactions = transactions.filter(t => new Date(t.date) <= endDate);
    }

    if (filters?.category) {
      transactions = transactions.filter(t => t.category === filters.category);
    }

    if (filters?.type) {
      transactions = transactions.filter(t => t.type === filters.type);
    }

    if (filters?.search) {
      const search = filters.search.toLowerCase();
      transactions = transactions.filter(t => 
        t.description.toLowerCase().includes(search) ||
        t.category.toLowerCase().includes(search)
      );
    }

    return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    return this.transactions.get(id);
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const newTransaction: Transaction = {
      ...transaction,
      id,
      userId: transaction.userId || null,
      createdAt: new Date(),
    };
    this.transactions.set(id, newTransaction);
    return newTransaction;
  }

  async createTransactions(transactions: InsertTransaction[]): Promise<Transaction[]> {
    const created: Transaction[] = [];
    for (const transaction of transactions) {
      const created_transaction = await this.createTransaction(transaction);
      created.push(created_transaction);
    }
    return created;
  }

  async updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined> {
    const existing = this.transactions.get(id);
    if (!existing) return undefined;

    const updated: Transaction = { ...existing, ...transaction };
    this.transactions.set(id, updated);
    return updated;
  }

  async deleteTransaction(id: string): Promise<boolean> {
    return this.transactions.delete(id);
  }

  async getCategories(): Promise<Category[]> {
    return Array.from(this.categories.values());
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const id = randomUUID();
    const newCategory: Category = { ...category, id };
    this.categories.set(id, newCategory);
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

    const transactions = await this.getTransactions(userId, filters);

    const income = transactions
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const expenses = transactions
      .filter(t => t.type === "expense")
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    return {
      totalIncome: income,
      totalExpenses: expenses,
      netSavings: income - expenses,
      transactionCount: transactions.length,
    };
  }

  async getCategoryBreakdown(userId?: string, type?: "income" | "expense"): Promise<{
    category: string;
    amount: number;
    count: number;
  }[]> {
    const filters: TransactionFilters = {};
    if (type) filters.type = type;

    const transactions = await this.getTransactions(userId, filters);
    const breakdown = new Map<string, { amount: number; count: number }>();

    transactions.forEach(transaction => {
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
}

export const storage = new MemStorage();
