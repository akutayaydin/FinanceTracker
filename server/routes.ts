import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTransactionSchema, transactionFiltersSchema } from "@shared/schema";
import { z, ZodError } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all transactions with optional filters
  app.get("/api/transactions", async (req, res) => {
    try {
      const filters = transactionFiltersSchema.parse(req.query);
      const transactions = await storage.getTransactions(undefined, filters);
      res.json(transactions);
    } catch (error) {
      res.status(400).json({ message: "Invalid filter parameters" });
    }
  });

  // Create single transaction
  app.post("/api/transactions", async (req, res) => {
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

  // Create multiple transactions (bulk upload)
  app.post("/api/transactions/bulk", async (req, res) => {
    try {
      console.log("Received bulk upload data:", JSON.stringify(req.body, null, 2));
      const transactions = z.array(insertTransactionSchema).parse(req.body);
      const created = await storage.createTransactions(transactions);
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

  // Update transaction
  app.patch("/api/transactions/:id", async (req, res) => {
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

  // Delete transaction
  app.delete("/api/transactions/:id", async (req, res) => {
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

  // Get financial summary
  app.get("/api/analytics/summary", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;
      
      const summary = await storage.getFinancialSummary(undefined, start, end);
      res.json(summary);
    } catch (error) {
      res.status(400).json({ message: "Invalid date parameters" });
    }
  });

  // Get category breakdown
  app.get("/api/analytics/categories", async (req, res) => {
    try {
      const { type } = req.query;
      const transactionType = type === "income" || type === "expense" ? type : undefined;
      
      const breakdown = await storage.getCategoryBreakdown(undefined, transactionType);
      res.json(breakdown);
    } catch (error) {
      res.status(500).json({ message: "Failed to get category breakdown" });
    }
  });

  // Get all categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: "Failed to get categories" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
