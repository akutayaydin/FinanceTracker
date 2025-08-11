import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useQuery } from "@tanstack/react-query";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  CreditCard, 
  PiggyBank, 
  AlertTriangle,
  CheckCircle,
  Target,
  Calendar,
  BarChart3,
  RefreshCw,
  Download,
  Share,
  Eye,
  EyeOff
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/financial-utils";

interface HealthMetric {
  category: string;
  score: number;
  status: 'excellent' | 'good' | 'fair' | 'poor';
  description: string;
  recommendation?: string;
}

interface FinancialSnapshot {
  overallScore: number;
  totalIncome: number;
  totalExpenses: number;
  netWorth: number;
  cashFlow: number;
  savingsRate: number;
  debtToIncomeRatio: number;
  emergencyFundMonths: number;
  budgetCompliance: number;
  metrics: HealthMetric[];
  trends: {
    income: { value: number; change: number };
    expenses: { value: number; change: number };
    savings: { value: number; change: number };
  };
  alerts: Array<{
    type: 'warning' | 'info' | 'success';
    message: string;
    action?: string;
  }>;
}

export function FinancialHealthSnapshot() {
  const [isVisible, setIsVisible] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ["/api/budgets"],
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["/api/accounts"],
  });

  const calculateFinancialHealth = (): FinancialSnapshot => {
    if (!Array.isArray(transactions)) {
      return {
        overallScore: 0,
        totalIncome: 0,
        totalExpenses: 0,
        netWorth: 0,
        cashFlow: 0,
        savingsRate: 0,
        debtToIncomeRatio: 0,
        emergencyFundMonths: 0,
        budgetCompliance: 0,
        metrics: [],
        trends: {
          income: { value: 0, change: 0 },
          expenses: { value: 0, change: 0 },
          savings: { value: 0, change: 0 }
        },
        alerts: []
      };
    }

    // Calculate basic financial metrics
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const recentTransactions = transactions.filter((tx: any) => new Date(tx.date) >= thirtyDaysAgo);

    const income = recentTransactions
      .filter((tx: any) => tx.type === 'income')
      .reduce((sum, tx: any) => sum + Math.abs(parseFloat(tx.amount)), 0);

    const expenses = recentTransactions
      .filter((tx: any) => tx.type === 'expense')
      .reduce((sum, tx: any) => sum + Math.abs(parseFloat(tx.amount)), 0);

    const netWorth = Array.isArray(accounts) ? accounts.reduce((sum: number, account: any) => sum + parseFloat(account.balance || 0), 0) : 0;
    const cashFlow = income - expenses;
    const savingsRate = income > 0 ? (cashFlow / income) * 100 : 0;

    // Emergency fund calculation (assume 3-6 months expenses is good)
    const monthlyExpenses = expenses;
    const emergencyFundMonths = monthlyExpenses > 0 ? netWorth / monthlyExpenses : 0;

    // Budget compliance
    const totalBudget = Array.isArray(budgets) ? budgets.reduce((sum: number, budget: any) => sum + parseFloat(budget.amount || 0), 0) : 0;
    const budgetCompliance = totalBudget > 0 ? Math.min(100, (1 - (expenses / totalBudget)) * 100) : 100;

    // Health metrics scoring
    const metrics: HealthMetric[] = [
      {
        category: "Cash Flow",
        score: cashFlow > 0 ? (cashFlow > income * 0.2 ? 100 : 70) : 20,
        status: cashFlow > 0 ? (cashFlow > income * 0.2 ? 'excellent' : 'good') : 'poor',
        description: cashFlow > 0 ? "Positive cash flow" : "Negative cash flow",
        recommendation: cashFlow <= 0 ? "Review expenses and increase income" : undefined
      },
      {
        category: "Savings Rate",
        score: savingsRate >= 20 ? 100 : savingsRate >= 10 ? 80 : savingsRate >= 5 ? 60 : 30,
        status: savingsRate >= 20 ? 'excellent' : savingsRate >= 10 ? 'good' : savingsRate >= 5 ? 'fair' : 'poor',
        description: `${savingsRate.toFixed(1)}% savings rate`,
        recommendation: savingsRate < 20 ? "Aim for 20% savings rate" : undefined
      },
      {
        category: "Emergency Fund",
        score: emergencyFundMonths >= 6 ? 100 : emergencyFundMonths >= 3 ? 80 : emergencyFundMonths >= 1 ? 60 : 30,
        status: emergencyFundMonths >= 6 ? 'excellent' : emergencyFundMonths >= 3 ? 'good' : emergencyFundMonths >= 1 ? 'fair' : 'poor',
        description: `${emergencyFundMonths.toFixed(1)} months coverage`,
        recommendation: emergencyFundMonths < 3 ? "Build 3-6 months emergency fund" : undefined
      },
      {
        category: "Budget Adherence",
        score: budgetCompliance >= 90 ? 100 : budgetCompliance >= 70 ? 80 : budgetCompliance >= 50 ? 60 : 30,
        status: budgetCompliance >= 90 ? 'excellent' : budgetCompliance >= 70 ? 'good' : budgetCompliance >= 50 ? 'fair' : 'poor',
        description: `${budgetCompliance.toFixed(1)}% on track`,
        recommendation: budgetCompliance < 70 ? "Review and adjust budget categories" : undefined
      }
    ];

    const overallScore = metrics.reduce((sum, metric) => sum + metric.score, 0) / metrics.length;

    // Generate alerts
    const alerts = [];
    if (cashFlow < 0) {
      alerts.push({
        type: 'warning' as const,
        message: "Your expenses exceed income this month",
        action: "Review spending patterns"
      });
    }
    if (emergencyFundMonths < 1) {
      alerts.push({
        type: 'warning' as const,
        message: "Low emergency fund reserves",
        action: "Start building emergency savings"
      });
    }
    if (savingsRate >= 20) {
      alerts.push({
        type: 'success' as const,
        message: "Excellent savings rate! You're on track for financial goals"
      });
    }

    return {
      overallScore,
      totalIncome: income,
      totalExpenses: expenses,
      netWorth,
      cashFlow,
      savingsRate,
      debtToIncomeRatio: 0, // Would need debt data
      emergencyFundMonths,
      budgetCompliance,
      metrics,
      trends: {
        income: { value: income, change: 5.2 }, // Would calculate from historical data
        expenses: { value: expenses, change: -2.1 },
        savings: { value: cashFlow, change: 12.3 }
      },
      alerts
    };
  };

  const snapshot = calculateFinancialHealth();

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600";
    if (score >= 70) return "text-blue-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBg = (score: number) => {
    if (score >= 90) return "bg-green-100";
    if (score >= 70) return "bg-blue-100";
    if (score >= 50) return "bg-yellow-100";
    return "bg-red-100";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'bg-green-100 text-green-800';
      case 'good': return 'bg-blue-100 text-blue-800';
      case 'fair': return 'bg-yellow-100 text-yellow-800';
      case 'poor': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Simulate refresh delay
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
  };

  const handleExport = () => {
    const data = {
      timestamp: new Date().toISOString(),
      overallScore: snapshot.overallScore,
      metrics: snapshot.metrics,
      summary: {
        income: snapshot.totalIncome,
        expenses: snapshot.totalExpenses,
        netWorth: snapshot.netWorth,
        savingsRate: snapshot.savingsRate
      }
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial-health-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  if (transactionsLoading) {
    return (
      <Card className="animate-pulse">
        <CardContent className="p-6">
          <div className="h-48 bg-slate-100 rounded"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold text-gray-900">
                Financial Health Snapshot
              </CardTitle>
              <p className="text-sm text-gray-600">
                Last updated: {formatDate(new Date())}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsVisible(!isVisible)}
              className="text-gray-600"
            >
              {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="text-gray-600"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              className="text-gray-600"
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {isVisible && (
        <CardContent className="space-y-6">
          {/* Overall Score */}
          <div className="text-center">
            <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full ${getScoreBg(snapshot.overallScore)} mb-4`}>
              <span className={`text-3xl font-bold ${getScoreColor(snapshot.overallScore)}`}>
                {Math.round(snapshot.overallScore)}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Overall Financial Health Score
            </h3>
            <p className="text-gray-600">
              {snapshot.overallScore >= 90 ? "Excellent" : 
               snapshot.overallScore >= 70 ? "Good" : 
               snapshot.overallScore >= 50 ? "Fair" : "Needs Improvement"}
            </p>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mx-auto mb-2">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(snapshot.totalIncome)}</p>
              <p className="text-sm text-gray-600">Monthly Income</p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <TrendingUp className="h-3 w-3 text-green-500" />
                <span className="text-xs text-green-600">+{snapshot.trends.income.change}%</span>
              </div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-lg mx-auto mb-2">
                <TrendingDown className="h-6 w-6 text-red-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(snapshot.totalExpenses)}</p>
              <p className="text-sm text-gray-600">Monthly Expenses</p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <TrendingDown className="h-3 w-3 text-green-500" />
                <span className="text-xs text-green-600">{snapshot.trends.expenses.change}%</span>
              </div>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mx-auto mb-2">
                <DollarSign className="h-6 w-6 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(snapshot.netWorth)}</p>
              <p className="text-sm text-gray-600">Net Worth</p>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg mx-auto mb-2">
                <PiggyBank className="h-6 w-6 text-purple-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{snapshot.savingsRate.toFixed(1)}%</p>
              <p className="text-sm text-gray-600">Savings Rate</p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <TrendingUp className="h-3 w-3 text-green-500" />
                <span className="text-xs text-green-600">+{snapshot.trends.savings.change}%</span>
              </div>
            </div>
          </div>

          {/* Health Metrics */}
          <div className="space-y-4">
            <h4 className="font-semibold text-gray-900">Health Metrics</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {snapshot.metrics.map((metric, index) => (
                <div key={index} className="p-4 bg-white rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <h5 className="font-medium text-gray-900">{metric.category}</h5>
                    <Badge className={getStatusColor(metric.status)}>
                      {metric.status}
                    </Badge>
                  </div>
                  <Progress value={metric.score} className="mb-2" />
                  <p className="text-sm text-gray-600 mb-1">{metric.description}</p>
                  {metric.recommendation && (
                    <p className="text-xs text-yellow-600 bg-yellow-50 p-2 rounded">
                      💡 {metric.recommendation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Alerts */}
          {snapshot.alerts.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-semibold text-gray-900">Important Alerts</h4>
              {snapshot.alerts.map((alert, index) => (
                <div key={index} className={`p-3 rounded-lg border ${
                  alert.type === 'warning' ? 'bg-yellow-50 border-yellow-200' :
                  alert.type === 'success' ? 'bg-green-50 border-green-200' :
                  'bg-blue-50 border-blue-200'
                }`}>
                  <div className="flex items-start gap-2">
                    {alert.type === 'warning' ? (
                      <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                    ) : alert.type === 'success' ? (
                      <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                    ) : (
                      <Target className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                      {alert.action && (
                        <p className="text-xs text-gray-600 mt-1">{alert.action}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-200">
            <Button size="sm" variant="outline" className="text-blue-600 border-blue-200">
              <Target className="h-4 w-4 mr-1" />
              Set Goals
            </Button>
            <Button size="sm" variant="outline" className="text-blue-600 border-blue-200">
              <Calendar className="h-4 w-4 mr-1" />
              Budget Review
            </Button>
            <Button size="sm" variant="outline" className="text-blue-600 border-blue-200">
              <Share className="h-4 w-4 mr-1" />
              Share Report
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}