import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, FileText, BarChart3, PieChart, Upload } from "lucide-react";
import KpiCards from "@/components/kpi-cards";
import SpendingTrendsChart from "@/components/charts/spending-trends-chart";
import CategoryBreakdownChart from "@/components/charts/category-breakdown-chart";
import { useQuery } from "@tanstack/react-query";

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("overview");

  const { data: transactions = [] } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const hasData = transactions.length > 0;

  const handleExportPDF = () => {
    // TODO: Implement PDF export functionality
    console.log("Export to PDF");
  };

  const handleExportCSV = () => {
    // TODO: Implement CSV export functionality
    console.log("Export to CSV");
  };

  return (
    <div className="p-6 space-y-6">
      {/* Welcome Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Financial Reports</h1>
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics Overview
          </TabsTrigger>
          <TabsTrigger value="charts" className="flex items-center gap-2">
            <PieChart className="h-4 w-4" />
            Visual Reports
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            Export Data
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <KpiCards />
        </TabsContent>

        <TabsContent value="charts" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <SpendingTrendsChart />
            <CategoryBreakdownChart />
          </div>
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
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">📊 Detailed Reports</h3>
                    <p className="text-sm text-gray-600">Comprehensive financial analysis with charts and insights</p>
                    <Button onClick={handleExportPDF} className="w-full flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Export PDF Report
                    </Button>
                  </div>
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">📁 Raw Data</h3>
                    <p className="text-sm text-gray-600">Export transaction data for use in spreadsheets or other tools</p>
                    <Button variant="outline" onClick={handleExportCSV} className="w-full flex items-center gap-2">
                      <Download className="h-4 w-4" />
                      Export CSV Data
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
