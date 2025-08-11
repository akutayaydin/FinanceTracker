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

  const { data: reviewTransactions = [] } = useQuery<ReviewTransaction[]>({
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

  // Recent transactions (last 5)
  const recentTransactions = transactions
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  // Group accounts by type for overview
  const accountsByType = accounts.reduce((acc, account) => {
    const type = account.type;
    if (!acc[type]) {
      acc[type] = { count: 0, total: 0 };
    }
    acc[type].count++;
    const balance = parseFloat(account.currentBalance || '0');
    if (type === 'credit_card' || type === 'loan' || type === 'credit') {
      acc[type].total -= Math.abs(balance);
    } else {
      acc[type].total += balance;
    }
    return acc;
  }, {} as Record<string, { count: number; total: number }>);

  // Category spending for current month
  const categorySpending = currentMonthTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, transaction) => {
      const category = transaction.category || 'Other';
      acc[category] = (acc[category] || 0) + Math.abs(parseFloat(transaction.amount));
      return acc;
    }, {} as Record<string, number>);

  const categoryChartData = Object.entries(categorySpending)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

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
                        {showBalances ? formatCurrency(parseFloat(account.currentBalance || '0')) : '••••'}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">{account.type.replace('_', ' ')}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 2. MONTHLY CASH FLOW */}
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

            <CollapsibleContent className="space-y-4 mt-4">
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

              {categoryChartData.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Spending by Category</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {categoryChartData.slice(0, 5).map((category, index) => (
                        <div key={category.name} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            />
                            <span className="text-sm font-medium">{category.name}</span>
                          </div>
                          <span className="text-sm font-bold">
                            {showBalances ? formatCurrency(category.value) : '••••'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </CollapsibleContent>
          </Collapsible>

          {/* 3. SAVINGS OPPORTUNITIES */}
          <Collapsible 
            open={expandedSections.savings} 
            onOpenChange={() => toggleSection('savings')}
          >
            <CollapsibleTrigger asChild>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Zap className="h-6 w-6 text-yellow-600" />
                      <div>
                        <CardTitle>Savings Opportunities</CardTitle>
                        <p className="text-sm text-gray-600">Ways to optimize your finances</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">
                        Opportunities
                      </Badge>
                      {expandedSections.savings ? 
                        <ChevronUp className="h-5 w-5" /> : 
                        <ChevronDown className="h-5 w-5" />
                      }
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-4 mt-4">
              <div className="grid grid-cols-1 gap-4">
                {/* High Spending Categories */}
                {categoryChartData.length > 0 && (
                  <Card className="border-yellow-200 bg-yellow-50/50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-yellow-100 rounded-lg">
                          <TrendingDown className="h-4 w-4 text-yellow-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-2">Top Spending Category</h3>
                          <p className="text-sm text-gray-600 mb-3">
                            Your highest expense category this month is <span className="font-medium text-gray-900">{categoryChartData[0]?.name}</span> 
                            {showBalances && ` at ${formatCurrency(categoryChartData[0]?.value || 0)}`}.
                          </p>
                          <div className="flex items-center gap-2 text-xs text-yellow-700 bg-yellow-100 px-2 py-1 rounded">
                            <Percent className="h-3 w-3" />
                            <span>Consider setting a budget for this category</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Account Optimization */}
                {accounts.some(acc => acc.type === 'checking' && parseFloat(acc.currentBalance || '0') > 10000) && (
                  <Card className="border-green-200 bg-green-50/50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <TrendingUp className="h-4 w-4 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-2">High Checking Balance</h3>
                          <p className="text-sm text-gray-600 mb-3">
                            You have significant funds in checking accounts. Consider moving excess to high-yield savings.
                          </p>
                          <div className="flex items-center gap-2 text-xs text-green-700 bg-green-100 px-2 py-1 rounded">
                            <Building2 className="h-3 w-3" />
                            <span>Potential to earn more interest</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Monthly Cash Flow Insight */}
                {freeToSpend > 1000 && (
                  <Card className="border-blue-200 bg-blue-50/50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Activity className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-2">Healthy Cash Flow</h3>
                          <p className="text-sm text-gray-600 mb-3">
                            {showBalances 
                              ? `You have ${formatCurrency(freeToSpend)} left after expenses this month.`
                              : 'You have positive cash flow this month.'
                            } Consider allocating some to savings or investments.
                          </p>
                          <div className="flex items-center gap-2 text-xs text-blue-700 bg-blue-100 px-2 py-1 rounded">
                            <Target className="h-3 w-3" />
                            <span>Great opportunity to build wealth</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Budget Recommendation */}
                {budgets.length === 0 && transactions.length > 10 && (
                  <Card className="border-purple-200 bg-purple-50/50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-purple-100 rounded-lg">
                          <Target className="h-4 w-4 text-purple-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-2">Create Your First Budget</h3>
                          <p className="text-sm text-gray-600 mb-3">
                            With {transactions.length} transactions, you have enough data to create meaningful budgets for better financial control.
                          </p>
                          <Button 
                            size="sm" 
                            onClick={() => window.location.href = '/budgets'}
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Set Up Budgets
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Emergency Fund Check */}
                {accounts.some(acc => acc.type === 'savings') && (
                  <Card className="border-indigo-200 bg-indigo-50/50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-indigo-100 rounded-lg">
                          <Building2 className="h-4 w-4 text-indigo-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-2">Emergency Fund Status</h3>
                          <p className="text-sm text-gray-600 mb-3">
                            Great job having savings accounts! Aim for 3-6 months of expenses in emergency savings.
                          </p>
                          <div className="flex items-center gap-2 text-xs text-indigo-700 bg-indigo-100 px-2 py-1 rounded">
                            <Calendar className="h-3 w-3" />
                            <span>Financial security foundation</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* APY Offers - High-Yield Savings Opportunities */}
                <Card className="border-emerald-200 bg-emerald-50/50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-emerald-100 rounded-lg">
                        <Percent className="h-4 w-4 text-emerald-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-2">High-Yield Savings APY</h3>
                        <p className="text-sm text-gray-600 mb-3">
                          Current top savings rates are around 4.5-5.2% APY. Compare your current rates to maximize earnings.
                        </p>
                        <div className="space-y-2 mb-3">
                          <div className="flex items-center justify-between text-xs bg-white/60 px-2 py-1 rounded">
                            <span>Marcus by Goldman Sachs</span>
                            <span className="font-semibold text-emerald-700">5.15% APY</span>
                          </div>
                          <div className="flex items-center justify-between text-xs bg-white/60 px-2 py-1 rounded">
                            <span>Ally Online Savings</span>
                            <span className="font-semibold text-emerald-700">4.85% APY</span>
                          </div>
                          <div className="flex items-center justify-between text-xs bg-white/60 px-2 py-1 rounded">
                            <span>Capital One 360 Performance</span>
                            <span className="font-semibold text-emerald-700">4.75% APY</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-100 px-2 py-1 rounded">
                          <TrendingUp className="h-3 w-3" />
                          <span>Potential extra earnings: ${Math.round((accounts.reduce((sum, acc) => sum + parseFloat(acc.currentBalance || '0'), 0) * 0.04) / 12)}/month</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Bills & Subscriptions Analysis */}
                {transactions.some(t => t.description?.toLowerCase().includes('subscription') || 
                                      t.description?.toLowerCase().includes('monthly') ||
                                      t.description?.toLowerCase().includes('netflix') ||
                                      t.description?.toLowerCase().includes('spotify') ||
                                      t.description?.toLowerCase().includes('amazon')) && (
                  <Card className="border-orange-200 bg-orange-50/50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-orange-100 rounded-lg">
                          <Clock className="h-4 w-4 text-orange-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-2">Subscription & Bills Review</h3>
                          <p className="text-sm text-gray-600 mb-3">
                            Found recurring charges that might be subscriptions. Review these for potential savings:
                          </p>
                          <div className="space-y-2 mb-3">
                            {transactions
                              .filter(t => t.description?.toLowerCase().includes('subscription') || 
                                          t.description?.toLowerCase().includes('netflix') ||
                                          t.description?.toLowerCase().includes('spotify') ||
                                          t.description?.toLowerCase().includes('amazon'))
                              .slice(0, 3)
                              .map((transaction, index) => (
                                <div key={index} className="flex items-center justify-between text-xs bg-white/60 px-2 py-1 rounded">
                                  <span className="truncate">{transaction.description}</span>
                                  <span className="font-semibold text-orange-700 ml-2">
                                    {formatCurrency(Math.abs(parseFloat(transaction.amount)))}
                                  </span>
                                </div>
                              ))
                            }
                          </div>
                          <div className="flex items-center gap-2 text-xs text-orange-700 bg-orange-100 px-2 py-1 rounded">
                            <Target className="h-3 w-3" />
                            <span>Cancel unused services to save money</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Bill Negotiation Opportunities */}
                {transactions.some(t => t.description?.toLowerCase().includes('electric') || 
                                      t.description?.toLowerCase().includes('phone') ||
                                      t.description?.toLowerCase().includes('internet') ||
                                      t.description?.toLowerCase().includes('insurance')) && (
                  <Card className="border-cyan-200 bg-cyan-50/50">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-cyan-100 rounded-lg">
                          <Activity className="h-4 w-4 text-cyan-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-2">Bill Negotiation Opportunities</h3>
                          <p className="text-sm text-gray-600 mb-3">
                            These recurring bills might have room for negotiation or better rates:
                          </p>
                          <div className="space-y-2 mb-3">
                            <div className="flex items-center gap-2 text-xs text-cyan-700 bg-white/60 px-2 py-1 rounded">
                              <span>📱 Phone/Internet Bills</span>
                              <span className="ml-auto">Call for promotional rates</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-cyan-700 bg-white/60 px-2 py-1 rounded">
                              <span>🏠 Insurance Policies</span>
                              <span className="ml-auto">Shop for better quotes</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-cyan-700 bg-white/60 px-2 py-1 rounded">
                              <span>⚡ Utility Bills</span>
                              <span className="ml-auto">Check energy plans</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-cyan-700 bg-cyan-100 px-2 py-1 rounded">
                            <ArrowDownRight className="h-3 w-3" />
                            <span>Potential savings: 10-30% on negotiated bills</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* 4. RECENT TRANSACTIONS */}
          <Collapsible 
            open={expandedSections.transactions} 
            onOpenChange={() => toggleSection('transactions')}
          >
            <CollapsibleTrigger asChild>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Clock className="h-6 w-6 text-purple-600" />
                      <div>
                        <CardTitle>Recent Transactions</CardTitle>
                        <p className="text-sm text-gray-600">Your latest financial activity</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{recentTransactions.length} recent</Badge>
                      {expandedSections.transactions ? 
                        <ChevronUp className="h-5 w-5" /> : 
                        <ChevronDown className="h-5 w-5" />
                      }
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-4 mt-4">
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

          {/* 5. BUDGET PROGRESS */}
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