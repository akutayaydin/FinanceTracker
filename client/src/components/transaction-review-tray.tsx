import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  AlertCircle,
  CheckCircle,
  Clock,
  ArrowRight,
  Zap,
  Tag,
  Plus
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/financial-utils";
import { useToast } from "@/hooks/use-toast";

interface ReviewTransaction {
  transaction: {
    id: string;
    description: string;
    merchant?: string;
    amount: string;
    date: string;
    category: string;
  };
  meta: {
    confidence: string;
    needsReview: boolean;
  };
  adminCategory: {
    id: string;
    name: string;
    color: string;
  };
}

interface AdminCategory {
  id: string;
  name: string;
  color: string;
  ledgerType: string;
}

export function TransactionReviewTray() {
  const [selectedTransaction, setSelectedTransaction] = useState<ReviewTransaction | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [subcategoryName, setSubcategoryName] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get transactions needing review
  const { data: reviewTransactions = [], isLoading: reviewLoading, refetch } = useQuery({
    queryKey: ["/api/transactions/review"],
  });

  // Get admin categories for the dropdown
  const { data: adminCategories = [] } = useQuery({
    queryKey: ["/api/admin/categories"],
  });

  // Apply category fix mutation
  const applyFixMutation = useMutation({
    mutationFn: async (data: {
      transactionId: string;
      adminCategoryId: string;
      subcategoryName?: string;
    }) => {
      const response = await fetch("/api/transactions/apply-category-fix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error("Failed to apply category fix");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Category Updated",
        description: "Transaction category has been updated and saved as your preference.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions/review"] });
      setIsDialogOpen(false);
      setSelectedTransaction(null);
      setSelectedCategoryId("");
      setSubcategoryName("");
    },
    onError: (error) => {
      toast({
        title: "Update Failed",
        description: "Failed to update transaction category. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleQuickFix = (transaction: ReviewTransaction, categoryId: string) => {
    applyFixMutation.mutate({
      transactionId: transaction.transaction.id,
      adminCategoryId: categoryId,
    });
  };

  const handleDetailedFix = () => {
    if (!selectedTransaction || !selectedCategoryId) return;
    
    applyFixMutation.mutate({
      transactionId: selectedTransaction.transaction.id,
      adminCategoryId: selectedCategoryId,
      subcategoryName: subcategoryName.trim() || undefined,
    });
  };

  const openDetailedDialog = (transaction: ReviewTransaction) => {
    setSelectedTransaction(transaction);
    setSelectedCategoryId(transaction.adminCategory?.id || "");
    setSubcategoryName("");
    setIsDialogOpen(true);
  };

  if (reviewLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-600"></div>
            <span className="ml-2 text-sm text-gray-600">Loading transactions...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (reviewTransactions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-700">
            <CheckCircle className="h-5 w-5" />
            All Set!
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
            No transactions need review. All your transactions are properly categorized.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-orange-600" />
              Review New Transactions
            </CardTitle>
            <Badge variant="secondary" className="bg-orange-100 text-orange-800">
              {reviewTransactions.length} items
            </Badge>
          </div>
          <p className="text-sm text-gray-600">
            These transactions have low-confidence categories. One tap to fix and create your personal preferences.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {reviewTransactions.slice(0, 5).map((item: ReviewTransaction) => (
            <div
              key={item.transaction.id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm truncate">
                    {item.transaction.merchant || item.transaction.description}
                  </span>
                  <Badge variant="outline" className="text-xs">
                    {Math.round(parseFloat(item.meta.confidence) * 100)}% confidence
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>{formatDate(item.transaction.date)}</span>
                  <span className="font-medium">
                    {formatCurrency(parseFloat(item.transaction.amount))}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-1">
                  <div 
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: item.adminCategory?.color || "#6B7280" }}
                  />
                  <span className="text-xs text-gray-600">
                    {item.transaction.category}
                  </span>
                </div>
              </div>
              
              <div className="flex items-center gap-2 ml-3">
                {/* Quick fix buttons for common categories */}
                {adminCategories
                  .filter((cat: AdminCategory) => 
                    ['Groceries', 'Dining & Coffee', 'Transportation', 'Bills & Utilities'].includes(cat.name)
                  )
                  .slice(0, 2)
                  .map((category: AdminCategory) => (
                    <Button
                      key={category.id}
                      size="sm"
                      variant="outline"
                      className="text-xs h-7 px-2"
                      onClick={() => handleQuickFix(item, category.id)}
                      disabled={applyFixMutation.isPending}
                    >
                      {category.name.split(' ')[0]}
                    </Button>
                  ))}
                
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2"
                  onClick={() => openDetailedDialog(item)}
                >
                  <Tag className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
          
          {reviewTransactions.length > 5 && (
            <div className="text-center pt-2">
              <Button variant="ghost" size="sm" onClick={() => refetch()}>
                View {reviewTransactions.length - 5} more transactions
                <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed categorization dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Fix Transaction Category</DialogTitle>
            <DialogDescription>
              Choose the correct category and optionally add a subcategory for better organization.
            </DialogDescription>
          </DialogHeader>
          
          {selectedTransaction && (
            <div className="space-y-4">
              {/* Transaction details */}
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="font-medium text-sm mb-1">
                  {selectedTransaction.transaction.merchant || selectedTransaction.transaction.description}
                </div>
                <div className="flex justify-between text-xs text-gray-600">
                  <span>{formatDate(selectedTransaction.transaction.date)}</span>
                  <span className="font-medium">
                    {formatCurrency(parseFloat(selectedTransaction.transaction.amount))}
                  </span>
                </div>
              </div>

              {/* Category selection */}
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {adminCategories
                      .filter((cat: AdminCategory) => cat.ledgerType === 'EXPENSE')
                      .map((category: AdminCategory) => (
                        <SelectItem key={category.id} value={category.id}>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: category.color }}
                            />
                            {category.name}
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Optional subcategory */}
              <div className="space-y-2">
                <Label htmlFor="subcategory">
                  Subcategory <span className="text-gray-500">(optional)</span>
                </Label>
                <Input
                  id="subcategory"
                  placeholder="e.g., Coffee shops, Gas stations"
                  value={subcategoryName}
                  onChange={(e) => setSubcategoryName(e.target.value)}
                />
                <p className="text-xs text-gray-500">
                  Create a personal subcategory that will be saved for similar merchants.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleDetailedFix}
              disabled={!selectedCategoryId || applyFixMutation.isPending}
            >
              {applyFixMutation.isPending ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 mr-2" />
                  Apply & Save Preference
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}