import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, decimal, integer, index, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Financial institutions (banks, credit unions, etc.)
export const institutions = pgTable("institutions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  logo: text("logo"),
  primaryColor: varchar("primary_color", { length: 7 }),
  url: text("url"),
  plaidInstitutionId: text("plaid_institution_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Bank accounts and financial accounts
export const accounts = pgTable("accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  institutionId: varchar("institution_id"),
  externalAccountId: text("external_account_id"), // Plaid/Teller account ID
  accessToken: text("access_token"), // Plaid access token
  plaidAccountId: text("plaid_account_id"), // Plaid-specific account ID
  name: text("name").notNull(),
  officialName: text("official_name"),
  type: varchar("type", { length: 50 }).notNull(), // checking, savings, credit, loan, investment
  subtype: varchar("subtype", { length: 50 }),
  mask: varchar("mask", { length: 10 }), // Last 4 digits
  currentBalance: decimal("current_balance", { precision: 12, scale: 2 }),
  availableBalance: decimal("available_balance", { precision: 12, scale: 2 }),
  creditLimit: decimal("credit_limit", { precision: 12, scale: 2 }),
  isActive: boolean("is_active").default(true),
  connectionSource: varchar("connection_source", { length: 20 }).default("manual"), // manual, plaid, teller
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: timestamp("date").notNull(),
  description: text("description").notNull(),
  rawAmount: decimal("raw_amount", { precision: 10, scale: 2 }).notNull(), // signed amount from bank
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(), // absolute value for display
  categoryId: varchar("category_id"),
  category: text("category").notNull(), // fallback for legacy data
  type: text("type", { enum: ["income", "expense"] }).notNull(), // legacy field
  merchant: text("merchant"),
  accountId: varchar("account_id"), // which account this transaction belongs to
  userId: varchar("user_id"),
  externalTransactionId: text("external_transaction_id"), // Plaid/Teller transaction ID
  isPending: boolean("is_pending").default(false),
  source: varchar("source", { length: 20 }).default("manual"), // manual, plaid, teller, csv
  createdAt: timestamp("created_at").defaultNow(),
});

// Admin-controlled main categories
export const adminCategories = pgTable("admin_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  ledgerType: text("ledger_type", { 
    enum: ["INCOME", "EXPENSE", "TRANSFER", "DEBT_PRINCIPAL", "DEBT_INTEREST", "ADJUSTMENT"] 
  }).notNull(),
  color: text("color").notNull(),
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User-specific merchant overrides and subcategories
export const userMerchantOverrides = pgTable("user_merchant_overrides", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  merchantName: text("merchant_name").notNull(),
  adminCategoryId: varchar("admin_category_id").notNull(), // references admin_categories
  subcategoryName: text("subcategory_name"), // optional user-defined subcategory
  confidence: decimal("confidence", { precision: 3, scale: 2 }).default("1.00"), // 1.0 for user overrides
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Legacy categories table (kept for backward compatibility)
export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  ledgerType: text("ledger_type", { 
    enum: ["INCOME", "EXPENSE", "TRANSFER", "DEBT_PRINCIPAL", "DEBT_INTEREST", "ADJUSTMENT"] 
  }).notNull(),
  color: text("color").notNull(),
  isDefault: text("is_default").default("false"), // for system-provided categories
  userId: varchar("user_id"), // null for system categories
  createdAt: timestamp("created_at").defaultNow(),
});

// Transaction categorization metadata
export const transactionCategorizationMeta = pgTable("transaction_categorization_meta", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  transactionId: varchar("transaction_id").notNull(),
  adminCategoryId: varchar("admin_category_id"),
  userMerchantOverrideId: varchar("user_merchant_override_id"),
  confidence: decimal("confidence", { precision: 3, scale: 2 }),
  categorizedBy: varchar("categorized_by", { length: 20 }).default("system"), // system, user, admin
  needsReview: boolean("needs_review").default(false), // for low-confidence transactions
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const budgets = pgTable("budgets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  limit: decimal("limit", { precision: 10, scale: 2 }).notNull(),
  spent: decimal("spent", { precision: 10, scale: 2 }).notNull().default("0"),
  userId: varchar("user_id"),
  category: text("category"),
  rationale: text("rationale"), // Explanation of why this amount was chosen
  budgetType: varchar("budget_type", { length: 20 }).default("manual"), // manual, wizard-generated
  createdAt: timestamp("created_at").defaultNow(),
});

export const goals = pgTable("goals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  target: decimal("target", { precision: 10, scale: 2 }).notNull(),
  saved: decimal("saved", { precision: 10, scale: 2 }).notNull().default("0"),
  userId: varchar("user_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  onboardingCompleted: boolean("onboarding_completed").default(false),
  onboardingSkipped: boolean("onboarding_skipped").default(false),
  isAdmin: boolean("is_admin").default(false),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status").default("free").notNull(), // free, active, canceled, past_due, trialing
  subscriptionPlan: text("subscription_plan").default("free").notNull(), // free, pro
  trialEndsAt: timestamp("trial_ends_at"),
  subscriptionEndsAt: timestamp("subscription_ends_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Subscription plans
export const subscriptionPlans = pgTable("subscription_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default("USD").notNull(),
  interval: text("interval").default("month").notNull(), // month, year
  trialDays: integer("trial_days").default(0),
  stripePriceId: text("stripe_price_id"),
  features: jsonb("features").default("[]"), // JSON array of feature strings
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Ledger types for proper financial classification
export type LedgerType = "INCOME" | "EXPENSE" | "TRANSFER" | "DEBT_PRINCIPAL" | "DEBT_INTEREST" | "ADJUSTMENT";

export const insertInstitutionSchema = createInsertSchema(institutions).omit({
  id: true,
  createdAt: true,
});

export const insertAccountSchema = createInsertSchema(accounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTransactionSchema = z.object({
  date: z.string().transform((str) => new Date(str)),
  description: z.string(),
  rawAmount: z.number().optional(), // signed amount from bank
  amount: z.string(),
  categoryId: z.string().optional(),
  category: z.string(), // fallback for legacy data
  type: z.enum(["income", "expense"]),
  merchant: z.string().optional(),
  accountId: z.string().optional(),
  userId: z.string().nullable().optional(),
  externalTransactionId: z.string().optional(),
  isPending: z.boolean().optional(),
  source: z.enum(["manual", "plaid", "teller", "csv"]).optional(),
});

export const insertBudgetSchema = createInsertSchema(budgets).omit({
  id: true,
  createdAt: true,
});

export const insertGoalSchema = createInsertSchema(goals).omit({
  id: true,
  createdAt: true,
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
});

export const insertAdminCategorySchema = createInsertSchema(adminCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserMerchantOverrideSchema = createInsertSchema(userMerchantOverrides).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTransactionCategorizationMetaSchema = createInsertSchema(transactionCategorizationMeta).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const upsertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertInstitution = z.infer<typeof insertInstitutionSchema>;
export type Institution = typeof institutions.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type Account = typeof accounts.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertAdminCategory = z.infer<typeof insertAdminCategorySchema>;
export type AdminCategory = typeof adminCategories.$inferSelect;
export type InsertUserMerchantOverride = z.infer<typeof insertUserMerchantOverrideSchema>;
export type UserMerchantOverride = typeof userMerchantOverrides.$inferSelect;
export type InsertTransactionCategorizationMeta = z.infer<typeof insertTransactionCategorizationMetaSchema>;
export type TransactionCategorizationMeta = typeof transactionCategorizationMeta.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;
export type InsertBudget = z.infer<typeof insertBudgetSchema>;
export type Budget = typeof budgets.$inferSelect;
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;
export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;

export const transactionFiltersSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  category: z.string().optional(),
  type: z.enum(["income", "expense"]).optional(),
  search: z.string().optional(),
});

export type TransactionFilters = z.infer<typeof transactionFiltersSchema>;

// Budget Wizard Types
export const budgetWizardSchema = z.object({
  // Household information
  relationship: z.enum(["single", "couple", "family"]),
  dependents: z.enum(["no-kids", "kids-0-5", "kids-6-12", "teens-13-17"]),
  adultsWorking: z.number().min(1).max(2),
  
  // Location
  zipCode: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  
  // Income
  netMonthlyIncome: z.number().positive(),
  
  // Housing
  rentOrMortgage: z.number().nonnegative(),
  utilities: z.number().nonnegative().optional(),
  
  // Transportation
  transportType: z.enum(["car", "public", "mixed"]),
  monthlyMiles: z.number().nonnegative().optional(), // For car
  transitPassCost: z.number().nonnegative().optional(), // For public transit
  
  // Childcare
  childcareType: z.enum(["none", "family", "family-care", "center"]).optional(),
  childcareHours: z.enum(["part-time", "full-time"]).optional(),
  
  // Savings & Debt
  emergencyFundMonths: z.number().min(1).max(6).default(3),
  debtMinimums: z.number().nonnegative().default(0),
  
  // Subscriptions
  streaming: z.number().nonnegative().default(0),
  phone: z.number().nonnegative().default(0),
  internet: z.number().nonnegative().default(0),
  gym: z.number().nonnegative().default(0),
});

export type BudgetWizardData = z.infer<typeof budgetWizardSchema>;

// Events tracking for KPIs and analytics
export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  eventType: varchar("event_type", { length: 50 }).notNull(), // sync_start, sync_complete, reauth_shown, reauth_completed, digest_viewed, tile_view, tile_click
  eventData: jsonb("event_data"), // Additional data like latency, tile_type, institution_id, etc.
  institutionId: varchar("institution_id"), // For sync-related events
  latencyMs: integer("latency_ms"), // For performance tracking
  success: boolean("success"), // For error tracking
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Sync status tracking per institution
export const syncStatus = pgTable("sync_status", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  institutionId: varchar("institution_id").notNull(),
  status: varchar("status", { length: 20 }).notNull(), // success, failed, reauth_required, pending
  lastSyncAt: timestamp("last_sync_at"),
  lastSuccessAt: timestamp("last_success_at"),
  retryCount: integer("retry_count").default(0),
  maxRetries: integer("max_retries").default(3),
  nextRetryAt: timestamp("next_retry_at"),
  errorMessage: text("error_message"),
  newTransactionsCount: integer("new_transactions_count").default(0),
  updatedTransactionsCount: integer("updated_transactions_count").default(0),
  duplicatesRemovedCount: integer("duplicates_removed_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// APY offers tracking
export const apyOffers = pgTable("apy_offers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bank: text("bank").notNull(),
  productName: text("product_name").notNull(),
  apyPct: decimal("apy_pct", { precision: 5, scale: 2 }).notNull(),
  apyBps: integer("apy_bps").notNull(),
  minDeposit: decimal("min_deposit", { precision: 10, scale: 2 }).default("0"),
  directDepositRequired: boolean("direct_deposit_required").default(false),
  monthlyFee: decimal("monthly_fee", { precision: 6, scale: 2 }).default("0"),
  productUrl: text("product_url"),
  sourceUrl: text("source_url"),
  asOfDate: timestamp("as_of_date").notNull(),
  notes: text("notes"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bills and subscriptions tracking
export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // bill, subscription, recurring_payment
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  frequency: varchar("frequency", { length: 20 }).notNull(), // monthly, yearly, weekly, quarterly
  nextDueDate: timestamp("next_due_date"),
  categoryId: varchar("category_id"),
  isActive: boolean("is_active").default(true),
  autoDetected: boolean("auto_detected").default(false), // If detected from transaction patterns
  merchantName: text("merchant_name"),
  lastChargeTransactionId: varchar("last_charge_transaction_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
});

export const insertSyncStatusSchema = createInsertSchema(syncStatus).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApyOfferSchema = createInsertSchema(apyOffers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Event = typeof events.$inferSelect;
export type InsertSyncStatus = z.infer<typeof insertSyncStatusSchema>;
export type SyncStatus = typeof syncStatus.$inferSelect;
export type InsertApyOffer = z.infer<typeof insertApyOfferSchema>;
export type ApyOffer = typeof apyOffers.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Subscription = typeof subscriptions.$inferSelect;
