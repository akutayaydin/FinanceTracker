import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  TrendingUp,
  TrendingDown,
  Eye,
  EyeOff,
  DollarSign,
  PieChart,
  BarChart3,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Wallet,
  Building2,
  Zap,
  Target,
  Calendar,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  ExternalLink,
  Percent,
  Clock
} from "lucide-react";
import { SyncDigest } from "./sync-digest";
import { TransactionReviewTray } from "./transaction-review-tray";
import { formatCurrency, formatDate } from "@/lib/financial-utils";
import { 
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import type { Account, Transaction } from "@shared/schema";

const COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

interface ProgressiveDisclosureOverviewProps {
  className?: string;
}

export default function ProgressiveDisclosureOverview({ className }: ProgressiveDisclosureOverviewProps) {
  const [showBalances, setShowBalances] = useState(true);
  const [expandedSections, setExpandedSections] = useState({
    netWorth: true,
    cashFlow: false,
    savings: true,
    transactions: true,
    budget: false
  });

  // Data fetching
  const { data: accounts = [], isLoading: accountsLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const { data: budgets = [] } = useQuery<any[]>({
    queryKey: ["/api/budgets"],
  });

  const { data: reviewTransactions = [] } = useQuery({
    queryKey: ["/api/transactions/review"],
  });

  // Calculate net worth
  const netWorth = accounts.reduce((total, account) => {
    const balance = parseFloat(account.currentBalance || '0');
    if (account.type === 'credit_card' || account.type === 'loan' || account.type === 'credit') {
      return total - Math.abs(balance);
    } else {
      return total + balance;
    }
  }, 0);

  // Current month calculations
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const currentMonthTransactions = transactions.filter(t => {
    const transactionDate = new Date(t.date);
    return transactionDate.getMonth() === currentMonth && transactionDate.getFullYear() === currentYear;
  });

  const monthlyIncome = currentMonthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const monthlyExpenses = currentMonthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);

  const freeToSpend = monthlyIncome - monthlyExpenses;

  // Account groups for summary
  const accountsByType = accounts.reduce((acc, account) => {
    const type = account.type || 'checking';
    if (!acc[type]) {
      acc[type] = { accounts: [], total: 0, count: 0 };
    }
    acc[type].accounts.push(account);
    acc[type].total += parseFloat(account.currentBalance || '0');
    acc[type].count += 1;
    return acc;
  }, {} as Record<string, { accounts: Account[], total: number, count: number }>);

  // Recent transactions (last 5)
  const recentTransactions = transactions
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3); // Top 3 for progressive disclosure

  // Income vs Expenses trend (last 6 months)
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    return date;
  }).reverse();

  const trendData = last6Months.map(month => {
    const monthTransactions = transactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate.getMonth() === month.getMonth() && 
             transactionDate.getFullYear() === month.getFullYear();
    });

    const income = monthTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const expenses = monthTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);

    return {
      month: month.toLocaleDateString('en-US', { month: 'short' }),
      income,
      expenses,
      net: income - expenses
    };
  });

  // Category breakdown for pie chart
  const categoryData = currentMonthTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      const category = t.category || 'Other';
      acc[category] = (acc[category] || 0) + Math.abs(parseFloat(t.amount));
      return acc;
    }, {} as Record<string, number>);

  const categoryChartData = Object.entries(categoryData)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'checking': return <Wallet className="h-4 w-4 text-green-600" />;
      case 'savings': return <Building2 className="h-4 w-4 text-blue-600" />;
      case 'credit_card': return <CreditCard className="h-4 w-4 text-red-600" />;
      case 'investment': return <TrendingUp className="h-4 w-4 text-purple-600" />;
      default: return <Wallet className="h-4 w-4 text-gray-600" />;
    }
  };

  if (accountsLoading || transactionsLoading) {
    return (
      <div className="space-y-4 p-4">
        {[...Array(5)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-24 bg-slate-100 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className={`max-w-4xl mx-auto ${className}`}>
      <div className="h-[calc(100vh-120px)] overflow-y-auto scroll-smooth">
        <div className="space-y-6 p-4 sm:p-6">
          
          {/* Transaction Review Tray - Only show if there are items to review */}
          {reviewTransactions.length > 0 && <TransactionReviewTray />}
          
          {/* 1. NET WORTH & BALANCES - Always visible */}
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <DollarSign className="h-6 w-6 text-blue-600" />
                  <div>
                    <CardTitle className="text-blue-900 dark:text-blue-100">Net Worth & Balances</CardTitle>
                    <p className="text-sm text-blue-700 dark:text-blue-300">Your financial position</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                      {showBalances ? formatCurrency(netWorth) : '••••••'}
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        {accounts.length} accounts
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowBalances(!showBalances)}
                        className="p-1 h-auto"
                      >
                        {showBalances ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
            
            {/* Always show account summary */}
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {accounts.map((account) => (
                  <Card key={account.id} className="bg-white/60 dark:bg-gray-800/60">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-2 mb-2">
                        {getAccountIcon(account.type)}
                        <span className="font-medium text-sm">{account.name}</span>
                      </div>
                      <p className="text-lg font-bold">
                        {showBalances ? formatCurrency(parseFloat(account.currentBalance || '0')) : '••••••'}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">{account.type?.replace('_', ' ')}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Action Cards - Always visible */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="cursor-pointer hover:shadow-md transition-all hover:scale-105" 
                  onClick={() => toggleSection('cashFlow')}>
              <CardContent className="p-4 text-center">
                <Activity className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <h3 className="font-medium text-sm">Cash Flow</h3>
                <p className="text-xs text-gray-500">Income & expenses</p>
              </CardContent>
            </Card>
            
            <Card className="cursor-pointer hover:shadow-md transition-all hover:scale-105" 
                  onClick={() => window.location.href = '/transactions'}>
              <CardContent className="p-4 text-center">
                <Clock className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                <h3 className="font-medium text-sm">Transactions</h3>
                <p className="text-xs text-gray-500">{transactions.length} total</p>
              </CardContent>
            </Card>
            
            <Card className="cursor-pointer hover:shadow-md transition-all hover:scale-105" 
                  onClick={() => window.location.href = '/budgets'}>
              <CardContent className="p-4 text-center">
                <Target className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                <h3 className="font-medium text-sm">Budgets</h3>
                <p className="text-xs text-gray-500">{budgets.length} active</p>
              </CardContent>
            </Card>
            
            <Card className="cursor-pointer hover:shadow-md transition-all hover:scale-105" 
                  onClick={() => window.location.href = '/analytics'}>
              <CardContent className="p-4 text-center">
                <BarChart3 className="h-8 w-8 text-indigo-600 mx-auto mb-2" />
                <h3 className="font-medium text-sm">Analytics</h3>
                <p className="text-xs text-gray-500">Deep insights</p>
              </CardContent>
            </Card>
          </div>

          {/* 2. MONTHLY CASH FLOW - Expandable */}
          <Collapsible 
            open={expandedSections.cashFlow} 
            onOpenChange={() => toggleSection('cashFlow')}
          >
            <CollapsibleTrigger asChild>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <DollarSign className="h-6 w-6 text-blue-600" />
                        <div>
                          <CardTitle className="text-blue-900 dark:text-blue-100">Net Worth & Balances</CardTitle>
                          <p className="text-sm text-blue-700 dark:text-blue-300">Your financial position</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                            {showBalances ? formatCurrency(netWorth) : '••••••'}
                          </p>
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-blue-700 dark:text-blue-300">
                              {accounts.length} accounts
                            </p>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowBalances(!showBalances);
                              }}
                              className="p-1 h-auto"
                            >
                              {showBalances ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                            </Button>
                          </div>
                        </div>
                        {expandedSections.netWorth ? 
                          <ChevronUp className="h-5 w-5 text-blue-600" /> : 
                          <ChevronDown className="h-5 w-5 text-blue-600" />
                        }
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              </CollapsibleTrigger>

              <CollapsibleContent className="space-y-4 mt-4">
                {/* Top 3 Account Types */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {Object.entries(accountsByType)
                    .sort((a, b) => Math.abs(b[1].total) - Math.abs(a[1].total))
                    .slice(0, 3)
                    .map(([type, data]) => (
                      <Card key={type} className="bg-white/50">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {getAccountIcon(type)}
                              <div>
                                <p className="font-medium capitalize">{type.replace('_', ' ')}</p>
                                <p className="text-sm text-gray-500">{data.count} accounts</p>
                              </div>
                            </div>
                            <p className="font-bold">
                              {showBalances ? formatCurrency(data.total) : '••••'}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </div>

                {Object.entries(accountsByType).length > 3 && (
                  <Button variant="outline" className="w-full" onClick={() => window.location.href = '/accounts'}>
                    See All {accounts.length} Accounts
                    <ExternalLink className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* 2. MONTHLY CASH FLOW - Priority B */}
          <div className="sticky top-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 pb-4">
            <Collapsible 
              open={expandedSections.cashFlow} 
              onOpenChange={() => toggleSection('cashFlow')}
            >
              <CollapsibleTrigger asChild>
                <Card className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Activity className="h-6 w-6 text-green-600" />
                        <div>
                          <CardTitle>Monthly Cash Flow</CardTitle>
                          <p className="text-sm text-gray-600">Income, expenses & free to spend</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className={`text-2xl font-bold ${freeToSpend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {showBalances ? formatCurrency(freeToSpend) : '••••••'}
                          </p>
                          <p className="text-sm text-gray-500">Free to spend</p>
                        </div>
                        {expandedSections.cashFlow ? 
                          <ChevronUp className="h-5 w-5" /> : 
                          <ChevronDown className="h-5 w-5" />
                        }
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              </CollapsibleTrigger>

              <CollapsibleContent className="space-y-4 mt-4 max-h-96 overflow-y-auto">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-green-700">Monthly Income</p>
                          <p className="text-xl font-bold text-green-900">
                            {showBalances ? formatCurrency(monthlyIncome) : '••••••'}
                          </p>
                        </div>
                        <ArrowUpRight className="h-6 w-6 text-green-600" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-red-700">Monthly Expenses</p>
                          <p className="text-xl font-bold text-red-900">
                            {showBalances ? formatCurrency(monthlyExpenses) : '••••••'}
                          </p>
                        </div>
                        <ArrowDownRight className="h-6 w-6 text-red-600" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* PRIMARY CHART: Income vs Expenses Trend */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Income vs Expenses Trend (6 Months)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 sm:h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" />
                          <YAxis tickFormatter={(value) => formatCurrency(value)} />
                          <Tooltip formatter={(value) => formatCurrency(value as number)} />
                          <Area 
                            type="monotone" 
                            dataKey="income" 
                            stackId="1"
                            stroke="#10B981" 
                            fill="#10B981"
                            fillOpacity={0.6}
                            name="Income"
                          />
                          <Area 
                            type="monotone" 
                            dataKey="expenses" 
                            stackId="2"
                            stroke="#EF4444" 
                            fill="#EF4444"
                            fillOpacity={0.6}
                            name="Expenses"
                          />
                          <Line 
                            type="monotone" 
                            dataKey="net" 
                            stroke="#3B82F6" 
                            strokeWidth={3}
                            name="Net Cash Flow"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* SECONDARY CHART: Category Breakdown */}
                {categoryChartData.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <PieChart className="h-5 w-5" />
                        Monthly Spending by Category
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <RechartsPieChart>
                              <Pie
                                data={categoryChartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={80}
                                dataKey="amount"
                                nameKey="category"
                              >
                                {categoryChartData.map((_, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip formatter={(value) => formatCurrency(value as number)} />
                            </RechartsPieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="space-y-2">
                          {categoryChartData.slice(0, 3).map((item, index) => (
                            <div key={item.category} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                              <div className="flex items-center gap-2">
                                <div 
                                  className="w-3 h-3 rounded-full" 
                                  style={{ backgroundColor: COLORS[index] }}
                                />
                                <span className="text-sm">{item.category}</span>
                              </div>
                              <span className="font-medium text-sm">{formatCurrency(item.amount)}</span>
                            </div>
                          ))}
                          {categoryChartData.length > 3 && (
                            <Button variant="outline" size="sm" className="w-full mt-2">
                              See All {categoryChartData.length} Categories
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* 3. SAVINGS OPPORTUNITIES - Priority C */}
          <Collapsible 
            open={expandedSections.savings} 
            onOpenChange={() => toggleSection('savings')}
          >
            <CollapsibleTrigger asChild>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Percent className="h-6 w-6 text-purple-600" />
                      <div>
                        <CardTitle>Savings Opportunities</CardTitle>
                        <p className="text-sm text-gray-600">APY offers, bills & subscriptions</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">3 opportunities</Badge>
                      {expandedSections.savings ? 
                        <ChevronUp className="h-5 w-5" /> : 
                        <ChevronDown className="h-5 w-5" />
                      }
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-4 mt-4 max-h-80 overflow-y-auto">
              <SyncDigest />
            </CollapsibleContent>
          </Collapsible>

          {/* 4. RECENT TRANSACTIONS - Priority D */}
          <Collapsible 
            open={expandedSections.transactions} 
            onOpenChange={() => toggleSection('transactions')}
          >
            <CollapsibleTrigger asChild>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Clock className="h-6 w-6 text-orange-600" />
                      <div>
                        <CardTitle>Recent Transactions</CardTitle>
                        <p className="text-sm text-gray-600">Latest activity in your accounts</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{transactions.length} total</Badge>
                      {expandedSections.transactions ? 
                        <ChevronUp className="h-5 w-5" /> : 
                        <ChevronDown className="h-5 w-5" />
                      }
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-4 mt-4 max-h-80 overflow-y-auto">
              <div className="space-y-3">
                {recentTransactions.map((transaction) => (
                  <Card key={transaction.id} className="bg-white/50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{transaction.description}</p>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span>{transaction.category}</span>
                            <span>•</span>
                            <span>{formatDate(transaction.date)}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${
                            transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(Math.abs(parseFloat(transaction.amount)))}
                          </p>
                          <p className="text-xs text-gray-500">{transaction.source || 'manual'}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              
              <Button variant="outline" className="w-full" onClick={() => window.location.href = '/transactions'}>
                See All {transactions.length} Transactions
                <ExternalLink className="h-4 w-4 ml-2" />
              </Button>
            </CollapsibleContent>
          </Collapsible>

          {/* 5. BUDGET PROGRESS - Priority E */}
          <Collapsible 
            open={expandedSections.budget} 
            onOpenChange={() => toggleSection('budget')}
          >
            <CollapsibleTrigger asChild>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Target className="h-6 w-6 text-indigo-600" />
                      <div>
                        <CardTitle>Budget Progress</CardTitle>
                        <p className="text-sm text-gray-600">Track your spending against budgets</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{budgets.length || 0} budgets</Badge>
                      {expandedSections.budget ? 
                        <ChevronUp className="h-5 w-5" /> : 
                        <ChevronDown className="h-5 w-5" />
                      }
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-4 mt-4">
              {budgets.length === 0 ? (
                <Card className="text-center py-8">
                  <CardContent>
                    <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Budgets Set</h3>
                    <p className="text-gray-500 mb-4">
                      Create budgets to track your spending and reach financial goals.
                    </p>
                    <Button onClick={() => window.location.href = '/budgets'}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Budget
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Button variant="outline" className="w-full" onClick={() => window.location.href = '/budgets'}>
                  View Budget Details
                  <ExternalLink className="h-4 w-4 ml-2" />
                </Button>
              )}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>
    </div>
  );
}