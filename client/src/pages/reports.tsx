import Header from "@/components/header";
import KpiCards from "@/components/kpi-cards";
import SpendingTrendsChart from "@/components/charts/spending-trends-chart";
import CategoryBreakdownChart from "@/components/charts/category-breakdown-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileText } from "lucide-react";

export default function Reports() {
  const handleExportPDF = () => {
    // TODO: Implement PDF export functionality
    console.log("Export to PDF");
  };

  const handleExportCSV = () => {
    // TODO: Implement CSV export functionality
    console.log("Export to CSV");
  };

  return (
    <>
      <Header 
        title="Reports"
        subtitle="Generate and export financial reports"
      />
      <main className="flex-1 p-6 overflow-auto">
        {/* Export Options */}
        <div className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Export Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4">
                <Button onClick={handleExportPDF} className="flex items-center space-x-2">
                  <FileText className="w-4 h-4" />
                  <span>Export PDF Report</span>
                </Button>
                <Button variant="outline" onClick={handleExportCSV} className="flex items-center space-x-2">
                  <Download className="w-4 h-4" />
                  <span>Export CSV Data</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Analytics Overview */}
        <KpiCards />

        {/* Charts Section */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <SpendingTrendsChart />
          <CategoryBreakdownChart />
        </div>
      </main>
    </>
  );
}
