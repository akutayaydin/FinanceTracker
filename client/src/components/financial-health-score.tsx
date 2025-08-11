import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart3, ArrowRight } from "lucide-react";
import { Link } from "wouter";

export function FinancialHealthScore() {
  const { data: transactions = [], isLoading: transactionsLoading } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ["/api/budgets"],
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["/api/accounts"],
  });

  const calculateOverallScore = () => {
    if (!Array.isArray(transactions)) return 0;

    // Calculate metrics for current month
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthTx = transactions.filter((tx: any) => new Date(tx.date) >= currentMonthStart);

    const currentIncome = currentMonthTx
      .filter((tx: any) => tx.type === 'income')
      .reduce((sum, tx: any) => sum + Math.abs(parseFloat(tx.amount)), 0);

    const currentExpenses = currentMonthTx
      .filter((tx: any) => tx.type === 'expense')
      .reduce((sum, tx: any) => sum + Math.abs(parseFloat(tx.amount)), 0);

    const netWorth = Array.isArray(accounts) ? accounts.reduce((sum: number, account: any) => sum + parseFloat(account.balance || 0), 0) : 0;
    const cashFlow = currentIncome - currentExpenses;
    const savingsRate = currentIncome > 0 ? (cashFlow / currentIncome) * 100 : 0;

    // Emergency fund calculation
    const monthlyExpenses = currentExpenses || 1000;
    const emergencyFundMonths = monthlyExpenses > 0 ? netWorth / monthlyExpenses : 0;

    // Budget compliance
    const totalBudget = Array.isArray(budgets) ? budgets.reduce((sum: number, budget: any) => sum + parseFloat(budget.amount || 0), 0) : 0;
    const budgetCompliance = totalBudget > 0 ? Math.max(0, Math.min(100, ((totalBudget - currentExpenses) / totalBudget) * 100)) : 100;

    // Calculate individual scores
    const cashFlowScore = cashFlow > 0 ? (cashFlow > currentIncome * 0.2 ? 100 : 70) : 20;
    const savingsScore = savingsRate >= 20 ? 100 : savingsRate >= 10 ? 80 : savingsRate >= 5 ? 60 : 30;
    const emergencyScore = emergencyFundMonths >= 6 ? 100 : emergencyFundMonths >= 3 ? 80 : emergencyFundMonths >= 1 ? 60 : 30;
    const budgetScore = budgetCompliance >= 90 ? 100 : budgetCompliance >= 70 ? 80 : budgetCompliance >= 50 ? 60 : 30;

    return (cashFlowScore + savingsScore + emergencyScore + budgetScore) / 4;
  };

  const overallScore = calculateOverallScore();

  const getScoreStatus = (score: number) => {
    if (score >= 90) return { text: "Excellent", color: "text-green-600", bg: "bg-green-500" };
    if (score >= 70) return { text: "Good", color: "text-blue-600", bg: "bg-blue-500" };
    if (score >= 50) return { text: "Fair", color: "text-yellow-600", bg: "bg-yellow-500" };
    return { text: "Needs Improvement", color: "text-red-600", bg: "bg-red-500" };
  };

  const status = getScoreStatus(overallScore);

  if (transactionsLoading) {
    return (
      <Card className="animate-pulse">
        <CardContent className="p-6">
          <div className="h-24 bg-slate-100 rounded"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Link href="/health">
      <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 hover:shadow-lg transition-all duration-300 cursor-pointer group">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <BarChart3 className="h-8 w-8 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  Financial Health Score
                </h3>
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12">
                    {/* Animated circular progress */}
                    <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        className="text-gray-200"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray={`${2 * Math.PI * 40}`}
                        strokeDashoffset={`${2 * Math.PI * 40 * (1 - overallScore / 100)}`}
                        className={`transition-all duration-1000 ease-out ${status.bg.replace('bg-', 'text-')}`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className={`text-sm font-bold ${status.color}`}>
                        {Math.round(overallScore)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      overallScore >= 90 ? 'bg-green-100 text-green-800' :
                      overallScore >= 70 ? 'bg-blue-100 text-blue-800' :
                      overallScore >= 50 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {status.text}
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Click for detailed analysis
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-gray-400 group-hover:text-blue-600 transition-colors duration-200" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}