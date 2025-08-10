import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Budget } from "@shared/schema";

const currency = (n: number) => n.toLocaleString(undefined, { style: "currency", currency: "USD" });

export default function BudgetsPage() {
  const [newBudget, setNewBudget] = useState({ name: "", limit: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSpent, setEditingSpent] = useState<{ [id: string]: string }>({});

  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ["/api/budgets"],
  });

  const createBudgetMutation = useMutation({
    mutationFn: async (budget: { name: string; limit: string }) => {
      const response = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(budget),
      });
      if (!response.ok) throw new Error("Failed to create budget");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budgets"] });
      setNewBudget({ name: "", limit: "" });
    },
  });

  const updateBudgetMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; spent?: string }) => {
      const response = await fetch(`/api/budgets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update budget");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budgets"] });
      setEditingId(null);
      setEditingSpent({});
    },
  });

  const deleteBudgetMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/budgets/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete budget");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budgets"] });
    },
  });

  const handleAddBudget = () => {
    const limit = parseFloat(newBudget.limit);
    if (!newBudget.name || isNaN(limit) || limit <= 0) return;
    
    createBudgetMutation.mutate({
      name: newBudget.name,
      limit: limit.toString(),
    });
  };

  const handleUpdateSpent = (id: string) => {
    const spentValue = editingSpent[id];
    if (!spentValue) return;
    
    const spent = parseFloat(spentValue);
    if (isNaN(spent) || spent < 0) return;
    
    updateBudgetMutation.mutate({
      id,
      spent: spent.toString(),
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="grid gap-4 md:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-muted rounded"></div>
                  <div className="h-2 bg-muted rounded"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Budget Management</h1>
        <p className="text-muted-foreground">
          Track your spending against monthly budgets
        </p>
      </div>

      {/* Create new budget */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New Budget
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Input
              placeholder="Budget name (e.g., Groceries, Entertainment)"
              value={newBudget.name}
              onChange={(e) => setNewBudget({ ...newBudget, name: e.target.value })}
              className="flex-1"
            />
            <Input
              placeholder="Monthly limit ($)"
              type="number"
              value={newBudget.limit}
              onChange={(e) => setNewBudget({ ...newBudget, limit: e.target.value })}
              className="w-40"
            />
            <Button 
              onClick={handleAddBudget}
              disabled={createBudgetMutation.isPending}
            >
              {createBudgetMutation.isPending ? "Adding..." : "Add Budget"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Budget list */}
      {budgets.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">
              No budgets created yet. Create your first budget to start tracking spending.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {(budgets as Budget[]).map((budget: Budget) => {
            const spent = parseFloat(budget.spent);
            const limit = parseFloat(budget.limit);
            const percentage = Math.min(100, (spent / limit) * 100);
            const isOverBudget = spent > limit;
            const remaining = limit - spent;

            return (
              <Card key={budget.id} className={isOverBudget ? "border-destructive" : ""}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{budget.name}</CardTitle>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(budget.id)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteBudgetMutation.mutate(budget.id)}
                        disabled={deleteBudgetMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {isOverBudget && (
                    <Badge variant="destructive" className="w-fit">
                      Over Budget
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Spent</span>
                      <span className={isOverBudget ? "text-destructive font-medium" : ""}>
                        {currency(spent)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Budget</span>
                      <span>{currency(limit)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Remaining</span>
                      <span className={remaining < 0 ? "text-destructive" : "text-emerald-600"}>
                        {currency(remaining)}
                      </span>
                    </div>
                  </div>

                  <Progress 
                    value={percentage} 
                    className="h-2"
                  />

                  <div className="text-center text-sm text-muted-foreground">
                    {Math.round(percentage)}% used
                  </div>

                  {/* Edit spent amount */}
                  {editingId === budget.id ? (
                    <div className="flex gap-2">
                      <Input
                        placeholder="Update spent amount"
                        type="number"
                        value={editingSpent[budget.id] || spent.toString()}
                        onChange={(e) => setEditingSpent({ 
                          ...editingSpent, 
                          [budget.id]: e.target.value 
                        })}
                        className="flex-1"
                      />
                      <Button
                        size="sm"
                        onClick={() => handleUpdateSpent(budget.id)}
                        disabled={updateBudgetMutation.isPending}
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingId(null);
                          setEditingSpent({});
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setEditingId(budget.id)}
                    >
                      Update Spent Amount
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}