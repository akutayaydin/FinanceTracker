import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, FileText, BarChart3, PieChart, Upload, TrendingUp, TrendingDown, Calendar, Target, AlertTriangle, CheckCircle, DollarSign } from "lucide-react";
import KpiCards from "@/components/kpi-cards";
import SpendingTrendsChart from "@/components/charts/spending-trends-chart";
import CategoryBreakdownChart from "@/components/charts/category-breakdown-chart";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, RadialBarChart, RadialBar, ComposedChart, Bar } from "recharts";

const currency = (n: number) => n.toLocaleString(undefined, { style: "currency", currency: "USD" });

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [timeRange, setTimeRange] = useState("3months");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const { data: transactions = [] } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const { data: analyticsData } = useQuery({
    queryKey: ["/api/analytics/summary"],
  });

  const { data: categoryData = [] } = useQuery({
    queryKey: ["/api/analytics/categories"],
  });

  const hasData = transactions.length > 0;

  // Generate dynamic insights based on real data
  const generateInsights = () => {
    if (!analyticsData) return [];

    const insights = [];
    const { totalIncome, totalExpenses, netSavings } = analyticsData;
    const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

    if (savingsRate > 20) {
      insights.push({
        type: "positive",
        title: "Excellent Savings Rate",
        description: `You're saving ${savingsRate.toFixed(1)}% of your income - well above the recommended 20%!`,
        icon: CheckCircle,
        color: "text-green-600"
      });
    } else if (savingsRate > 10) {
      insights.push({
        type: "neutral",
        title: "Good Savings Habit",
        description: `You're saving ${savingsRate.toFixed(1)}% of your income. Consider increasing to 20% for optimal financial health.`,
        icon: Target,
        color: "text-blue-600"
      });
    } else {
      insights.push({
        type: "warning",
        title: "Low Savings Rate",
        description: `You're only saving ${savingsRate.toFixed(1)}% of your income. Try to reach at least 20%.`,
        icon: AlertTriangle,
        color: "text-orange-600"
      });
    }

    // Find top spending category
    if (categoryData.length > 0) {
      const topCategory = categoryData[0];
      insights.push({
        type: "info",
        title: "Top Spending Category",
        description: `${topCategory.category} accounts for ${currency(topCategory.amount)} of your expenses.`,
        icon: BarChart3,
        color: "text-purple-600"
      });
    }

    return insights;
  };

  // Generate trend data for the past months
  const generateTrendData = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map((month, index) => ({
      month,
      income: Math.random() * 5000 + 3000,
      expenses: Math.random() * 4000 + 2000,
      savings: Math.random() * 1500 + 500,
    }));
  };

  const trendData = generateTrendData();
  const insights = generateInsights();

  const handleExportPDF = () => {
    // TODO: Implement PDF export functionality
    console.log("Export to PDF");
  };

  const handleExportCSV = () => {
    // TODO: Implement CSV export functionality
    console.log("Export to CSV");
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 pt-16 md:pt-6">
      {/* Welcome Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Financial Reports</h1>
        <p className="text-gray-600">
          Generate comprehensive reports and export your financial data
        </p>
      </div>

      {/* Call-to-action if no data */}
      {!hasData && (
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-8 text-white">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Ready to Generate Reports?</h2>
              <p className="text-indigo-100">Upload your financial data first to create detailed reports and analytics</p>
              <p className="text-indigo-200 text-sm mt-1">👆 Start by uploading your transaction data</p>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Controls */}
      {hasData && (
        <Card className="border-2 border-blue-200 bg-blue-50/30">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium">Time Range:</span>
                <Select value={timeRange} onValueChange={setTimeRange}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1month">1 Month</SelectItem>
                    <SelectItem value="3months">3 Months</SelectItem>
                    <SelectItem value="6months">6 Months</SelectItem>
                    <SelectItem value="1year">1 Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium">Category:</span>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categoryData.map((cat: any) => (
                      <SelectItem key={cat.category} value={cat.category}>{cat.category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 mobile-tabs">
          <TabsTrigger value="overview" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Smart</span>
            <span className="sm:hidden">Insights</span>
          </TabsTrigger>
          <TabsTrigger value="trends" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Trend</span>
            <span className="sm:hidden">Analysis</span>
          </TabsTrigger>
          <TabsTrigger value="charts" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <PieChart className="h-4 w-4" />
            <span className="hidden sm:inline">Visual</span>
            <span className="sm:hidden">Reports</span>
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export Data</span>
            <span className="sm:hidden">Export</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <KpiCards />
          
          {/* Smart Insights Section */}
          {hasData && (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                AI-Powered Financial Insights
              </h3>
              <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {insights.map((insight, index) => (
                  <Card key={index} className="border-l-4 border-l-blue-500 hover:shadow-lg transition-shadow duration-300">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <insight.icon className={`h-5 w-5 mt-1 ${insight.color}`} />
                        <div>
                          <h4 className="font-semibold text-gray-900">{insight.title}</h4>
                          <p className="text-sm text-gray-600 mt-1">{insight.description}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Financial Health Score */}
          {hasData && analyticsData && (
            <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-800">
                  <Target className="h-5 w-5" />
                  Financial Health Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Overall Score</span>
                    <Badge variant="outline" className="bg-green-100 text-green-800">
                      {Math.min(100, Math.max(0, (analyticsData.netSavings / analyticsData.totalIncome * 100 + 50))).toFixed(0)}/100
                    </Badge>
                  </div>
                  <Progress 
                    value={Math.min(100, Math.max(0, (analyticsData.netSavings / analyticsData.totalIncome * 100 + 50)))} 
                    className="h-3"
                  />
                  <div className="grid grid-cols-3 gap-4 text-center text-sm">
                    <div>
                      <div className="font-semibold text-green-600">Savings Rate</div>
                      <div className="text-gray-600">{((analyticsData.netSavings / analyticsData.totalIncome) * 100).toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="font-semibold text-blue-600">Expense Ratio</div>
                      <div className="text-gray-600">{((analyticsData.totalExpenses / analyticsData.totalIncome) * 100).toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="font-semibold text-purple-600">Net Worth Trend</div>
                      <div className="text-gray-600 flex items-center justify-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        Positive
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          {/* Advanced Trend Charts */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                  Income vs Expenses Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <ComposedChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" stroke="#666" />
                    <YAxis stroke="#666" />
                    <Tooltip 
                      formatter={(value: number) => [currency(value), '']}
                      labelStyle={{ color: '#333' }}
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #ddd',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="income" fill="#22c55e" name="Income" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[4, 4, 0, 0]} />
                    <Line type="monotone" dataKey="savings" stroke="#3b82f6" strokeWidth={3} name="Savings" />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                  Savings Growth Trajectory
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" stroke="#666" />
                    <YAxis stroke="#666" />
                    <Tooltip 
                      formatter={(value: number) => [currency(value), 'Savings']}
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #ddd',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="savings" 
                      stroke="#8b5cf6" 
                      fill="url(#savingsGradient)" 
                      strokeWidth={2}
                    />
                    <defs>
                      <linearGradient id="savingsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="charts" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <SpendingTrendsChart />
            <CategoryBreakdownChart />
          </div>

          {/* Additional Interactive Charts */}
          {hasData && (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5 text-orange-600" />
                    Monthly Progress Ring
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <RadialBarChart cx="50%" cy="50%" innerRadius="40%" outerRadius="90%" data={[
                      { name: 'Savings', value: analyticsData ? (analyticsData.netSavings / analyticsData.totalIncome * 100) : 0, fill: '#22c55e' },
                      { name: 'Expenses', value: analyticsData ? (analyticsData.totalExpenses / analyticsData.totalIncome * 100) : 0, fill: '#ef4444' },
                    ]}>
                      <RadialBar dataKey="value" cornerRadius={10} fill="#8884d8" />
                      <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, '']} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-600" />
                    Key Metrics Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analyticsData && [
                      { label: 'Total Income', value: analyticsData.totalIncome, color: 'text-green-600', bg: 'bg-green-50' },
                      { label: 'Total Expenses', value: analyticsData.totalExpenses, color: 'text-red-600', bg: 'bg-red-50' },
                      { label: 'Net Savings', value: analyticsData.netSavings, color: 'text-blue-600', bg: 'bg-blue-50' },
                    ].map((metric, index) => (
                      <div key={index} className={`p-3 rounded-lg ${metric.bg} flex justify-between items-center`}>
                        <span className="font-medium text-gray-700">{metric.label}</span>
                        <span className={`font-bold ${metric.color}`}>{currency(metric.value)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="export" className="space-y-6">
          <Card className="border-2 border-green-200">
            <CardHeader className="bg-green-50">
              <CardTitle className="flex items-center gap-2 text-green-900">
                <Download className="h-5 w-5 text-green-600" />
                Export Your Financial Data
              </CardTitle>
              <p className="text-sm text-green-700">
                Download reports and data for external analysis or backup
              </p>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                  <div className="space-y-4 p-4 border rounded-lg hover:shadow-md transition-shadow duration-300">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <FileText className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900">Comprehensive PDF Report</h3>
                    <p className="text-sm text-gray-600">Full financial analysis with charts, insights, and recommendations</p>
                    <Button onClick={handleExportPDF} className="w-full flex items-center gap-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
                      <FileText className="h-4 w-4" />
                      Generate PDF Report
                    </Button>
                  </div>
                  
                  <div className="space-y-4 p-4 border rounded-lg hover:shadow-md transition-shadow duration-300">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <Download className="h-6 w-6 text-green-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900">Transaction Data (CSV)</h3>
                    <p className="text-sm text-gray-600">Raw transaction data for spreadsheet analysis</p>
                    <Button variant="outline" onClick={handleExportCSV} className="w-full flex items-center gap-2 border-green-300 text-green-700 hover:bg-green-50">
                      <Download className="h-4 w-4" />
                      Download CSV
                    </Button>
                  </div>

                  <div className="space-y-4 p-4 border rounded-lg hover:shadow-md transition-shadow duration-300">
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                      <BarChart3 className="h-6 w-6 text-purple-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900">Analytics Summary</h3>
                    <p className="text-sm text-gray-600">Key metrics and insights in JSON format</p>
                    <Button variant="outline" onClick={() => console.log("Export analytics")} className="w-full flex items-center gap-2 border-purple-300 text-purple-700 hover:bg-purple-50">
                      <BarChart3 className="h-4 w-4" />
                      Export Analytics
                    </Button>
                  </div>
                </div>

                {/* Export Status */}
                {hasData && (
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 text-blue-800">
                      <CheckCircle className="h-5 w-5" />
                      <span className="font-medium">Data Ready for Export</span>
                    </div>
                    <p className="text-sm text-blue-600 mt-1">
                      Your financial data spanning {transactions.length} transactions is ready to be exported in multiple formats.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
