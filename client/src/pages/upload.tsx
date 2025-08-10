import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, FileText, BarChart3, Target, CheckCircle, AlertTriangle } from "lucide-react";
import FileUploadZone from "@/components/file-upload-zone";
import KpiCards from "@/components/kpi-cards";
import SpendingTrendsChart from "@/components/charts/spending-trends-chart";
import CategoryBreakdownChart from "@/components/charts/category-breakdown-chart";
import TransactionsTable from "@/components/transactions-table";
import { useQuery } from "@tanstack/react-query";

export default function UploadPage() {
  const [activeTab, setActiveTab] = useState("upload");

  const { data: transactions = [] } = useQuery({
    queryKey: ["/api/transactions"],
  });

  const hasData = transactions.length > 0;

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 pt-16 md:pt-6">
      {/* Welcome Header */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Upload Your Financial Data</h1>
        <p className="text-gray-600">
          Import bank statements and credit card data to start tracking your finances
        </p>
      </div>

      {/* Getting Started Guide */}
      {!hasData && (
        <div className="bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl p-8 text-white">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <Upload className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Ready to Import Your Financial Data?</h2>
              <p className="text-purple-100">Upload CSV files from your bank to get powerful insights and analytics</p>
            </div>
          </div>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6">
        <TabsList className="grid w-full grid-cols-3 mobile-tabs">
          <TabsTrigger value="upload" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">Upload</span>
            <span className="sm:hidden">Files</span>
          </TabsTrigger>
          <TabsTrigger value="preview" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Data</span>
            <span className="sm:hidden">Preview</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center justify-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Quick</span>
            <span className="sm:hidden">Analytics</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          <Card className="border-2 border-blue-200">
            <CardHeader className="bg-blue-50">
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <Upload className="h-5 w-5 text-blue-600" />
                Import Your Bank Data
              </CardTitle>
              <p className="text-sm text-blue-700">
                Supported formats: CSV files from banks, credit cards, and financial institutions
              </p>
            </CardHeader>
            <CardContent className="p-6">
              <FileUploadZone />
              
              {/* Help Guide */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 text-lg font-bold">1</div>
                  <h4 className="font-semibold text-gray-900">Download from Bank</h4>
                  <p className="text-sm text-gray-600">Export CSV from your online banking</p>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 text-lg font-bold">2</div>
                  <h4 className="font-semibold text-gray-900">Upload Here</h4>
                  <p className="text-sm text-gray-600">Drag & drop or click to upload</p>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 text-lg font-bold">3</div>
                  <h4 className="font-semibold text-gray-900">Get Insights</h4>
                  <p className="text-sm text-gray-600">View analytics and manage budgets</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Imported Data Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionsTable limit={20} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <KpiCards />
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <SpendingTrendsChart />
            <CategoryBreakdownChart />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
