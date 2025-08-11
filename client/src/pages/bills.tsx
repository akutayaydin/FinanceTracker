import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  CreditCard, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  CheckCircle, 
  AlertTriangle,
  Search,
  Filter,
  Plus,
  Edit3,
  Trash2
} from "lucide-react";
import TransactionsTable from "@/components/transactions-table";
import { formatCurrency, formatDate } from "@/lib/financial-utils";

interface BillSubscription {
  id: string;
  name: string;
  amount: number;
  frequency: 'monthly' | 'yearly' | 'quarterly';
  category: string;
  nextDue: string;
  status: 'active' | 'cancelled' | 'paused';
  autoDetected?: boolean;
}

export default function BillsPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");

  const queryClient = useQueryClient();

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ["/api/budgets"],
  });

  // Auto-detect subscriptions from transactions
  const detectSubscriptions = (): BillSubscription[] => {
    if (!Array.isArray(transactions)) return [];

    const subscriptionTransactions = transactions.filter((tx: any) => 
      tx.category === 'Subscriptions' || 
      tx.category === 'Utilities' ||
      tx.category === 'Insurance' ||
      tx.category === 'Rent'
    );

    // Group by similar descriptions to find recurring payments
    const groupedTransactions: { [key: string]: any[] } = {};
    
    subscriptionTransactions.forEach((tx: any) => {
      // Create a normalized description for grouping
      const normalizedDesc = tx.description
        .replace(/\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}|\*+|\d+/g, '') // Remove dates and card numbers
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      
      if (!groupedTransactions[normalizedDesc]) {
        groupedTransactions[normalizedDesc] = [];
      }
      groupedTransactions[normalizedDesc].push(tx);
    });

    // Find recurring payments (2+ occurrences)
    const recurringPayments = Object.entries(groupedTransactions)
      .filter(([_, txs]) => txs.length >= 2)
      .map(([normalizedDesc, txs]) => {
        const latestTx = txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
        const avgAmount = txs.reduce((sum, tx) => sum + Math.abs(parseFloat(tx.amount)), 0) / txs.length;
        
        // Estimate frequency based on transaction dates
        const dates = txs.map(tx => new Date(tx.date)).sort((a, b) => a.getTime() - b.getTime());
        const daysBetween = dates.length > 1 
          ? (dates[dates.length - 1].getTime() - dates[0].getTime()) / (1000 * 60 * 60 * 24) / (dates.length - 1)
          : 30;
        
        let frequency: 'monthly' | 'yearly' | 'quarterly' = 'monthly';
        if (daysBetween > 300) frequency = 'yearly';
        else if (daysBetween > 80) frequency = 'quarterly';

        // Calculate next due date
        const lastDate = new Date(latestTx.date);
        const nextDue = new Date(lastDate);
        if (frequency === 'monthly') nextDue.setMonth(nextDue.getMonth() + 1);
        else if (frequency === 'quarterly') nextDue.setMonth(nextDue.getMonth() + 3);
        else nextDue.setFullYear(nextDue.getFullYear() + 1);

        return {
          id: `auto-${normalizedDesc.replace(/\s/g, '-')}`,
          name: latestTx.description,
          amount: avgAmount,
          frequency,
          category: latestTx.category,
          nextDue: nextDue.toISOString(),
          status: 'active' as const,
          autoDetected: true
        };
      });

    return recurringPayments;
  };

  const detectedSubscriptions = detectSubscriptions();

  // Calculate subscription metrics
  const monthlyTotal = detectedSubscriptions.reduce((sum, sub) => {
    if (sub.frequency === 'monthly') return sum + sub.amount;
    if (sub.frequency === 'quarterly') return sum + (sub.amount / 3);
    if (sub.frequency === 'yearly') return sum + (sub.amount / 12);
    return sum;
  }, 0);

  const annualTotal = monthlyTotal * 12;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getFrequencyColor = (frequency: string) => {
    switch (frequency) {
      case 'monthly': return 'bg-blue-100 text-blue-800';
      case 'quarterly': return 'bg-purple-100 text-purple-800';
      case 'yearly': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredSubscriptions = detectedSubscriptions.filter(sub =>
    search === "" || 
    sub.name.toLowerCase().includes(search.toLowerCase()) ||
    sub.category.toLowerCase().includes(search.toLowerCase())
  );

  if (transactionsLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 pt-16 md:pt-6">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-32 bg-slate-100 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 pt-16 md:pt-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Bills & Subscriptions</h1>
        <p className="text-gray-600">
          Track and manage your recurring payments and subscriptions
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Bills</p>
                <p className="text-2xl font-bold text-gray-900">
                  {detectedSubscriptions.filter(s => s.status === 'active').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Monthly Total</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(monthlyTotal)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Annual Total</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(annualTotal)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Calendar className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Due This Month</p>
                <p className="text-2xl font-bold text-gray-900">
                  {detectedSubscriptions.filter(sub => {
                    const dueDate = new Date(sub.nextDue);
                    const now = new Date();
                    return dueDate.getMonth() === now.getMonth() && dueDate.getFullYear() === now.getFullYear();
                  }).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">All Transactions</TabsTrigger>
          <TabsTrigger value="manage">Manage Bills</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Detected Subscriptions & Bills</CardTitle>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Input
                      placeholder="Search bills..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-10 w-64"
                    />
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {filteredSubscriptions.length === 0 ? (
                <div className="text-center py-12">
                  <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Bills Detected</h3>
                  <p className="text-gray-500">
                    Upload transaction data or connect your bank account to automatically detect recurring payments.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSubscriptions.map((subscription) => (
                    <div key={subscription.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                            <CreditCard className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{subscription.name}</h4>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="secondary" className={getStatusColor(subscription.status)}>
                                {subscription.status}
                              </Badge>
                              <Badge variant="secondary" className={getFrequencyColor(subscription.frequency)}>
                                {subscription.frequency}
                              </Badge>
                              <Badge variant="secondary" className="bg-gray-100 text-gray-700">
                                {subscription.category}
                              </Badge>
                              {subscription.autoDetected && (
                                <Badge variant="secondary" className="bg-green-100 text-green-700">
                                  Auto-detected
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-semibold text-gray-900">
                            {formatCurrency(subscription.amount)}
                          </p>
                          <p className="text-sm text-gray-500">
                            Next: {formatDate(new Date(subscription.nextDue))}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bills & Subscription Transactions</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <TransactionsTable 
                showFilters={true} 
                filterByCategory="Subscriptions"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manage" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Manage Your Bills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Plus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Bill Management Coming Soon</h3>
                <p className="text-gray-500">
                  The ability to manually add, edit, and manage your bills and subscriptions will be available here.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}