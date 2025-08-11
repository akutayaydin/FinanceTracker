import { db } from "./db";
import { adminCategories } from "@shared/schema";

const defaultAdminCategories = [
  // Income categories
  { name: "Salary", ledgerType: "INCOME", color: "#10B981", sortOrder: 1 },
  { name: "Freelance", ledgerType: "INCOME", color: "#059669", sortOrder: 2 },
  { name: "Investments", ledgerType: "INCOME", color: "#047857", sortOrder: 3 },
  { name: "Side Income", ledgerType: "INCOME", color: "#065F46", sortOrder: 4 },
  
  // Essential Expenses
  { name: "Bills & Utilities", ledgerType: "EXPENSE", color: "#DC2626", sortOrder: 10 },
  { name: "Subscriptions", ledgerType: "EXPENSE", color: "#B91C1C", sortOrder: 11 },
  { name: "Insurance", ledgerType: "EXPENSE", color: "#991B1B", sortOrder: 12 },
  { name: "Housing", ledgerType: "EXPENSE", color: "#7F1D1D", sortOrder: 13 },
  
  // Transportation
  { name: "Transportation", ledgerType: "EXPENSE", color: "#2563EB", sortOrder: 20 },
  { name: "Gas & Fuel", ledgerType: "EXPENSE", color: "#1D4ED8", sortOrder: 21 },
  { name: "Public Transit", ledgerType: "EXPENSE", color: "#1E40AF", sortOrder: 22 },
  
  // Food & Dining
  { name: "Groceries", ledgerType: "EXPENSE", color: "#16A34A", sortOrder: 30 },
  { name: "Dining & Coffee", ledgerType: "EXPENSE", color: "#15803D", sortOrder: 31 },
  { name: "Delivery & Takeout", ledgerType: "EXPENSE", color: "#166534", sortOrder: 32 },
  
  // Lifestyle & Entertainment
  { name: "Entertainment", ledgerType: "EXPENSE", color: "#9333EA", sortOrder: 40 },
  { name: "Shopping", ledgerType: "EXPENSE", color: "#7C3AED", sortOrder: 41 },
  { name: "Health & Fitness", ledgerType: "EXPENSE", color: "#6D28D9", sortOrder: 42 },
  { name: "Personal Care", ledgerType: "EXPENSE", color: "#5B21B6", sortOrder: 43 },
  
  // Financial
  { name: "Bank Fees", ledgerType: "EXPENSE", color: "#EA580C", sortOrder: 50 },
  { name: "Interest & Finance", ledgerType: "EXPENSE", color: "#C2410C", sortOrder: 51 },
  { name: "Taxes", ledgerType: "EXPENSE", color: "#9A3412", sortOrder: 52 },
  
  // Transfers & Adjustments
  { name: "Transfers", ledgerType: "TRANSFER", color: "#6B7280", sortOrder: 60 },
  { name: "Adjustments", ledgerType: "ADJUSTMENT", color: "#4B5563", sortOrder: 61 },
  
  // Catch-all
  { name: "Other", ledgerType: "EXPENSE", color: "#6B7280", sortOrder: 100 },
] as const;

export async function seedAdminCategories() {
  try {
    console.log("Seeding admin categories...");
    
    // Check if admin categories already exist
    const existingCategories = await db.select().from(adminCategories);
    
    if (existingCategories.length > 0) {
      console.log(`Found ${existingCategories.length} existing admin categories. Skipping seed.`);
      return;
    }
    
    // Insert default admin categories
    const insertedCategories = await db
      .insert(adminCategories)
      .values(defaultAdminCategories)
      .returning();
    
    console.log(`Successfully seeded ${insertedCategories.length} admin categories.`);
    return insertedCategories;
  } catch (error) {
    console.error("Error seeding admin categories:", error);
    throw error;
  }
}