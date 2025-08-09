import Header from "@/components/header";
import FileUploadZone from "@/components/file-upload-zone";
import KpiCards from "@/components/kpi-cards";
import SpendingTrendsChart from "@/components/charts/spending-trends-chart";
import CategoryBreakdownChart from "@/components/charts/category-breakdown-chart";
import TransactionsTable from "@/components/transactions-table";

export default function Upload() {
  return (
    <>
      <Header 
        title="Financial Analytics"
        subtitle="Upload and analyze your financial data"
      />
      <main className="flex-1 p-6 overflow-auto">
        {/* Upload Section */}
        <div className="mb-8">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Upload Financial Data</h3>
            <FileUploadZone />
          </div>
        </div>

        {/* Analytics Overview */}
        <KpiCards />

        {/* Charts Section */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <SpendingTrendsChart />
          <CategoryBreakdownChart />
        </div>

        {/* Recent Transactions */}
        <TransactionsTable />
      </main>
    </>
  );
}
