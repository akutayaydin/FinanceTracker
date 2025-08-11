import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  PiggyBank, 
  AlertTriangle, 
  Lightbulb,
  Calendar,
  Target,
  ChevronRight,
  X
} from "lucide-react";

interface FinancialTip {
  id: string;
  type: 'insight' | 'warning' | 'opportunity' | 'achievement';
  title: string;
  description: string;
  actionable: boolean;
  priority: 'high' | 'medium' | 'low';
  category: string;
  amount?: number;
  percentage?: number;
  createdAt: string;
}

interface FinancialTipsResponse {
  dailyInsights: FinancialTip[];
  weeklyTrends: FinancialTip[];
  budgetAlerts: FinancialTip[];
  savingsOpportunities: FinancialTip[];
  lastUpdated: string;
}

export default function FinancialTipsSidebar() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'budget' | 'savings'>('daily');

  const { data: tips, isLoading } = useQuery<FinancialTipsResponse>({
    queryKey: ["/api/financial-tips"],
    refetchInterval: 1000 * 60 * 30, // Refresh every 30 minutes
  });

  const getTipIcon = (type: FinancialTip['type']) => {
    switch (type) {
      case 'insight':
        return <Lightbulb className="h-4 w-4 text-blue-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'opportunity':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'achievement':
        return <Target className="h-4 w-4 text-purple-500" />;
      default:
        return <DollarSign className="h-4 w-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: FinancialTip['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getCurrentTips = () => {
    if (!tips) return [];
    
    switch (activeTab) {
      case 'daily':
        return tips.dailyInsights;
      case 'weekly':
        return tips.weeklyTrends;
      case 'budget':
        return tips.budgetAlerts;
      case 'savings':
        return tips.savingsOpportunities;
      default:
        return tips.dailyInsights;
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (isLoading) {
    return (
      <div className="fixed right-4 top-20 z-40">
        <Card className="w-80 shadow-lg border border-gray-200 dark:border-gray-700">
          <CardContent className="p-4">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed right-4 top-20 z-40">
      <Card className={`shadow-lg border border-gray-200 dark:border-gray-700 transition-all duration-300 ${
        isExpanded ? 'w-96' : 'w-80'
      }`}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PiggyBank className="h-5 w-5 text-blue-500" />
              <CardTitle className="text-lg">Financial Insights</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
                className="h-6 w-6 p-0"
              >
                <ChevronRight className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
              </Button>
            </div>
          </div>
          
          {tips?.lastUpdated && (
            <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
              <Calendar className="h-3 w-3" />
              Updated {new Date(tips.lastUpdated).toLocaleTimeString()}
            </div>
          )}
        </CardHeader>

        <CardContent className="pt-0">
          {/* Tab Navigation */}
          <div className="flex gap-1 mb-4 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
            {[
              { key: 'daily', label: 'Daily', count: tips?.dailyInsights.length || 0 },
              { key: 'weekly', label: 'Weekly', count: tips?.weeklyTrends.length || 0 },
              { key: 'budget', label: 'Budget', count: tips?.budgetAlerts.length || 0 },
              { key: 'savings', label: 'Save', count: tips?.savingsOpportunities.length || 0 },
            ].map((tab) => (
              <Button
                key={tab.key}
                variant={activeTab === tab.key ? "default" : "ghost"}
                size="sm"
                onClick={() => setActiveTab(tab.key as any)}
                className="flex-1 text-xs relative"
              >
                {tab.label}
                {tab.count > 0 && (
                  <Badge variant="secondary" className="ml-1 text-xs px-1 min-w-0 h-4">
                    {tab.count}
                  </Badge>
                )}
              </Button>
            ))}
          </div>

          {/* Tips List */}
          <ScrollArea className={`${isExpanded ? 'h-96' : 'h-80'}`}>
            <div className="space-y-3">
              {getCurrentTips().length > 0 ? (
                getCurrentTips().map((tip) => (
                  <div
                    key={tip.id}
                    className="p-3 rounded-lg border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        {getTipIcon(tip.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                            {tip.title}
                          </h4>
                          <Badge className={`text-xs ${getPriorityColor(tip.priority)}`}>
                            {tip.priority}
                          </Badge>
                        </div>
                        
                        <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-2">
                          {tip.description}
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <span className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                              {tip.category}
                            </span>
                            {tip.amount && (
                              <span className="font-medium text-green-600 dark:text-green-400">
                                {formatAmount(tip.amount)}
                              </span>
                            )}
                            {tip.percentage && (
                              <span className="font-medium text-blue-600 dark:text-blue-400">
                                {tip.percentage > 0 ? '+' : ''}{tip.percentage.toFixed(1)}%
                              </span>
                            )}
                          </div>
                          
                          {tip.actionable && (
                            <Button variant="outline" size="sm" className="text-xs h-6 px-2">
                              Action
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <PiggyBank className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No {activeTab} insights available</p>
                  <p className="text-xs mt-1">Check back later for personalized tips</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}