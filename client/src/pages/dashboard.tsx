import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, PieChart, TrendingUp, Upload, List, Target } from "lucide-react";
import EnhancedAnalytics from "@/components/enhanced-analytics";
import TransactionsTable from "@/components/transactions-table";
import { useQuery } from "@tanstack/react-query";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview");

  const { data: transactions = [] } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const hasData = transactions.length > 0;

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 pt-16 md:pt-6">
      {/* Welcome Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Financial Dashboard</h1>
        <p className="text-gray-600">
          Your complete financial overview and insights in one place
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
        <TabsList className="grid w-full grid-cols-3 mobile-tabs">
          <TabsTrigger value="overview" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Financial</span>
            <span className="sm:hidden">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <PieChart className="h-4 w-4" />
            <span className="hidden sm:inline">Detailed</span>
            <span className="sm:hidden">Analytics</span>
          </TabsTrigger>
          <TabsTrigger value="recent" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <List className="h-4 w-4" />
            <span className="hidden sm:inline">Recent</span>
            <span className="sm:hidden">Activity</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <EnhancedAnalytics />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <EnhancedAnalytics />
        </TabsContent>

        <TabsContent value="recent" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <List className="h-5 w-5" />
                Recent Transactions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionsTable limit={10} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
