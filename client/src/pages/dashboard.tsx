import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, PieChart, TrendingUp, Upload, List, Target, Home, Activity, FileText } from "lucide-react";
import ProgressiveDisclosureOverview from "@/components/progressive-disclosure-overview";
import MobileOptimizedDeepAnalytics from "@/components/mobile-optimized-deep-analytics";
import TransactionsTable from "@/components/transactions-table";
import { useQuery } from "@tanstack/react-query";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview");

  const { data: transactions = [], isLoading, error } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const hasData = (transactions as any[]).length > 0;
  
  console.log("Dashboard data status:", {
    transactionsCount: (transactions as any[]).length,
    isLoading,
    error: error?.message,
    hasData
  });

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 pt-16 md:pt-6">
      {/* Welcome Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Financial Dashboard</h1>
        <p className="text-gray-600">
          Your complete financial overview with AI-powered insights and dynamic charts
        </p>
      </div>

      {/* Call-to-action if no data */}
      {!hasData && (
        <div className="bg-gradient-to-r from-green-500 to-blue-600 rounded-xl p-8 text-white">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <Upload className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Get Started with Your Financial Data</h2>
              <p className="text-green-100">Upload your transaction data to see powerful insights and analytics</p>
              <p className="text-green-200 text-sm mt-1">👆 Upload CSV files from your bank or credit card</p>
            </div>
          </div>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center justify-center gap-2">
            <Home className="h-4 w-4" />
            <span className="sm:hidden">Overview</span>
            <span className="hidden sm:inline">Smart Overview</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center justify-center gap-2">
            <PieChart className="h-4 w-4" />
            <span className="sm:hidden">Analytics</span>
            <span className="hidden sm:inline">Deep Analytics</span>
          </TabsTrigger>
          <TabsTrigger value="recent" className="flex items-center justify-center gap-2">
            <Activity className="h-4 w-4" />
            <span className="sm:hidden">Activity</span>
            <span className="hidden sm:inline">Recent Activity</span>
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center justify-center gap-2">
            <FileText className="h-4 w-4" />
            <span className="sm:hidden">Reports</span>
            <span className="hidden sm:inline">Financial Reports</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <ProgressiveDisclosureOverview />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <MobileOptimizedDeepAnalytics />
        </TabsContent>

        <TabsContent value="recent" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Transactions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionsTable limit={15} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Financial Reports
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Detailed Reports Coming Soon</h3>
                <p className="text-gray-500">Advanced financial reports and export features will be available here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
