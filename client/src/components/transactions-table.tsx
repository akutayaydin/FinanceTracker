import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Download, TrendingUp, TrendingDown, Edit3, Save, X, Trash2, Building2, Upload, Wand2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/financial-utils";
import { useToast } from "@/hooks/use-toast";
import { defaultCategories, getLedgerTypeColor, getLedgerTypeLabel } from "@/lib/transaction-classifier";
import type { Transaction, TransactionFilters, LedgerType } from "@shared/schema";

interface TransactionsTableProps {
  limit?: number;
  showFilters?: boolean;
  filterByCategory?: string; // New prop to filter by specific category
}

export default function TransactionsTable({ limit, showFilters = false, filterByCategory }: TransactionsTableProps) {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Transaction>>({});
  const [categoryFilter, setCategoryFilter] = useState(filterByCategory || "");
  const [typeFilter, setTypeFilter] = useState("");
  const pageSize = limit || 10;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ["/api/categories"],
    queryFn: async () => {
      const response = await fetch("/api/categories");
      const data = await response.json();
      return data.map((cat: any) => cat.name);
    },
  });

  const { data: transactions, isLoading, error } = useQuery({
    queryKey: ["/api/transactions", { search, categoryFilter, typeFilter }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (categoryFilter) params.append("category", categoryFilter);
      if (typeFilter) params.append("type", typeFilter);
      
      const response = await fetch(`/api/transactions?${params}`);
      const data = await response.json();
      // Ensure we always return an array
      const result = Array.isArray(data) ? data : [];
      console.log("TransactionsTable data:", {
        responseStatus: response.status,
        dataLength: result.length,
        sampleData: result.slice(0, 2),
        search,
        categoryFilter,
        typeFilter,
        limit
      });
      return result;
    },
    staleTime: 0, // Always refetch for fresh data
    gcTime: 0, // Don't cache old data
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Transaction>) => {
      const response = await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update transaction");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/categories"] });
      setEditingId(null);
      setEditForm({});
      toast({ title: "Success", description: "Transaction updated successfully!" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update transaction", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/transactions/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete transaction");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/categories"] });
      toast({ title: "Success", description: "Transaction deleted successfully!" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete transaction", variant: "destructive" });
    },
  });

  const recategorizeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/transactions/recategorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Failed to recategorize transactions");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/categories"] });
      toast({ 
        title: "Success", 
        description: `Re-categorized ${data.updatedCount} transactions with smart AI matching` 
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to recategorize transactions", variant: "destructive" });
    },
  });

  const bulkDeleteManualMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/transactions/bulk-delete-manual", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Failed to delete manual entries");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/categories"] });
      toast({ 
        title: "Success", 
        description: `Deleted ${data.deletedCount} manual entries` 
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete manual entries", variant: "destructive" });
    },
  });

  const startEdit = (transaction: Transaction) => {
    setEditingId(transaction.id);
    setEditForm({
      description: transaction.description,
      merchant: transaction.merchant,
      category: transaction.category,
      amount: transaction.amount,
      type: transaction.type,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = () => {
    if (!editingId) return;
    updateMutation.mutate({ id: editingId, ...editForm });
  };

  const deleteTransaction = (id: string) => {
    if (confirm("Are you sure you want to delete this transaction?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleBulkDeleteManual = () => {
    const manualCount = Array.isArray(transactions) 
      ? transactions.filter(t => !t.source || t.source === 'manual').length 
      : 0;
    
    if (manualCount === 0) {
      toast({ title: "No Manual Entries", description: "No manual entries found to delete" });
      return;
    }

    if (confirm(`Are you sure you want to delete all ${manualCount} manual entries? This cannot be undone. Your CSV uploads and bank imports will remain.`)) {
      bulkDeleteManualMutation.mutate();
    }
  };

  const handleExport = () => {
    if (!Array.isArray(transactions) || transactions.length === 0) return;

    const csvContent = [
      ["Date", "Description", "Category", "Amount", "Type"],
      ...transactions.map((t: Transaction) => [
        formatDate(new Date(t.date)),
        t.description,
        t.category,
        t.amount,
        t.type
      ])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "Food & Dining": "bg-blue-100 text-blue-800",
      "Transportation": "bg-purple-100 text-purple-800",
      "Utilities": "bg-yellow-100 text-yellow-800",
      "Entertainment": "bg-red-100 text-red-800",
      "Healthcare": "bg-cyan-100 text-cyan-800",
      "Shopping": "bg-pink-100 text-pink-800",
      "Salary": "bg-green-100 text-green-800",
      "Freelance": "bg-lime-100 text-lime-800",
      "Investment": "bg-indigo-100 text-indigo-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  // Filter and paginate
  let filteredTransactions = Array.isArray(transactions) ? transactions : [];
  
  if (search) {
    filteredTransactions = filteredTransactions.filter((transaction: Transaction) =>
      transaction.description.toLowerCase().includes(search.toLowerCase()) ||
      transaction.category.toLowerCase().includes(search.toLowerCase())
    );
  }

  // Apply local filtering as backup if backend doesn't support it
  if (categoryFilter && categoryFilter !== "all") {
    filteredTransactions = filteredTransactions.filter((transaction: Transaction) =>
      transaction.category === categoryFilter
    );
  }

  if (typeFilter && typeFilter !== "all") {
    filteredTransactions = filteredTransactions.filter((transaction: Transaction) =>
      transaction.type === typeFilter
    );
  }

  const paginatedTransactions = limit 
    ? filteredTransactions.slice(0, limit)
    : filteredTransactions.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
      );

  const totalPages = Math.ceil(filteredTransactions.length / pageSize);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-slate-100 rounded animate-pulse"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    console.error("TransactionsTable error:", error);
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <p className="text-lg font-medium text-red-600">Error loading transactions</p>
            <p className="text-slate-600">{error instanceof Error ? error.message : "Please try refreshing"}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Recent Transactions</CardTitle>
          {showFilters && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Input
                  placeholder="Search transactions..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 w-64"
                />
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              </div>
              
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Subscriptions">Subscriptions</SelectItem>
                  <SelectItem value="Utilities">Utilities</SelectItem>
                  <SelectItem value="Food & Dining">Food & Dining</SelectItem>
                  <SelectItem value="Transportation">Transportation</SelectItem>
                  <SelectItem value="Shopping">Shopping</SelectItem>
                  <SelectItem value="Entertainment">Entertainment</SelectItem>
                  <SelectItem value="Healthcare">Healthcare</SelectItem>
                  <SelectItem value="Insurance">Insurance</SelectItem>
                  <SelectItem value="Gas">Gas</SelectItem>
                  <SelectItem value="Rent">Rent</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
              
              <Button 
                variant="outline" 
                onClick={() => recategorizeMutation.mutate()}
                disabled={recategorizeMutation.isPending}
              >
                <Wand2 className="w-4 h-4 mr-2" />
                {recategorizeMutation.isPending ? "Categorizing..." : "Smart Categorize"}
              </Button>
              <Button 
                variant="outline" 
                onClick={handleBulkDeleteManual}
                disabled={bulkDeleteManualMutation.isPending}
                className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {bulkDeleteManualMutation.isPending ? "Deleting..." : "Delete Manual Entries"}
              </Button>
              <Button variant="outline" onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        {paginatedTransactions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-lg font-medium text-slate-900">No transactions found</p>
            <p className="text-slate-600">
              {Array.isArray(transactions) ? 
                `Found ${transactions.length} transactions total, but none on current page` : 
                "Upload your financial data to see transactions here"
              }
            </p>
            <div className="mt-4 text-xs text-gray-400">
              Debug: isLoading={isLoading.toString()}, 
              transactions={Array.isArray(transactions) ? transactions.length : 'null'}, 
              paginated={paginatedTransactions.length},
              limit={limit || 'no limit'}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed sm:table-auto">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-2 sm:px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-20 sm:w-auto">Date</th>
                  <th className="px-2 sm:px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-32 sm:w-auto">Description</th>
                  <th className="px-2 sm:px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-24 sm:w-auto hidden sm:table-cell">Category</th>
                  <th className="px-2 sm:px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-20 sm:w-auto hidden md:table-cell">Source</th>
                  <th className="px-2 sm:px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-20 sm:w-auto">Amount</th>
                  <th className="px-2 sm:px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-16 sm:w-auto">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {paginatedTransactions.map((transaction: Transaction) => {
                  const isEditing = editingId === transaction.id;
                  return (
                    <tr key={transaction.id} className="hover:bg-slate-50">
                      <td className="px-2 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-slate-900">
                        <div className="sm:hidden">
                          {formatDate(new Date(transaction.date)).split('/').join('/')}
                        </div>
                        <div className="hidden sm:block">
                          {formatDate(new Date(transaction.date))}
                        </div>
                      </td>
                      <td className="px-2 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-slate-900">
                        {isEditing ? (
                          <Input
                            value={editForm.description || ""}
                            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                            className="w-full text-xs sm:text-sm"
                          />
                        ) : (
                          <div className="overflow-hidden">
                            <div className="font-medium truncate" title={transaction.description}>
                              {transaction.description}
                            </div>
                            {/* Show category on mobile since it's hidden in table */}
                            <div className="sm:hidden text-xs text-gray-500 mt-1">
                              <Badge variant="secondary" className={`${getCategoryColor(transaction.category)} text-xs`}>
                                {transaction.category}
                              </Badge>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-2 sm:px-6 py-3 sm:py-4 whitespace-nowrap hidden sm:table-cell">
                        {isEditing ? (
                          <Select
                            value={editForm.category || ""}
                            onValueChange={(value) => setEditForm({ ...editForm, category: value })}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              {categories.map((category: string) => (
                                <SelectItem key={category} value={category}>
                                  {category}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant="secondary" className={getCategoryColor(transaction.category)}>
                            {transaction.category}
                          </Badge>
                        )}
                      </td>
                      <td className="px-2 sm:px-6 py-3 sm:py-4 whitespace-nowrap hidden md:table-cell">
                        {transaction.source === 'plaid' ? (
                          <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs">
                            <Building2 className="w-3 h-3 mr-1" />
                            Bank Import
                          </Badge>
                        ) : transaction.source === 'csv' ? (
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                            <Upload className="w-3 h-3 mr-1" />
                            CSV Upload
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                            Manual Entry
                          </Badge>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {isEditing ? (
                          <Input
                            type="number"
                            step="0.01"
                            value={editForm.amount || ""}
                            onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                            className="w-full"
                          />
                        ) : (
                          <span className={transaction.type === "income" ? "text-financial-income" : "text-financial-expense"}>
                            {transaction.type === "income" ? "+" : "-"}{formatCurrency(Math.abs(parseFloat(transaction.amount)))}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {isEditing ? (
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              onClick={saveEdit}
                              disabled={updateMutation.isPending}
                            >
                              <Save className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={cancelEdit}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => startEdit(transaction)}
                            >
                              <Edit3 className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => deleteTransaction(transaction.id)}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        
        {!limit && transactions && transactions.length > pageSize && (
          <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between">
            <div className="text-sm text-slate-700">
              Showing <span className="font-medium">{(currentPage - 1) * pageSize + 1}</span> to{" "}
              <span className="font-medium">{Math.min(currentPage * pageSize, transactions.length)}</span> of{" "}
              <span className="font-medium">{transactions.length}</span> transactions
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                Previous
              </Button>
              
              {[...Array(Math.min(5, totalPages))].map((_, i) => {
                const page = i + 1;
                return (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </Button>
                );
              })}
              
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}