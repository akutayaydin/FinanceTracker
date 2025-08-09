import Header from "@/components/header";
import KpiCards from "@/components/kpi-cards";
import SpendingTrendsChart from "@/components/charts/spending-trends-chart";
import CategoryBreakdownChart from "@/components/charts/category-breakdown-chart";
import TransactionsTable from "@/components/transactions-table";

export default function Dashboard() {
  return (
    <>
      <Header 
        title="Dashboard"
        subtitle="Overview of your financial data"
      />
      <main className="flex-1 p-6 overflow-auto">
        {/* Analytics Overview */}
        <KpiCards />

        {/* Charts Section */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <SpendingTrendsChart />
          <CategoryBreakdownChart />
        </div>

        {/* Recent Transactions */}
        <TransactionsTable limit={10} />
      </main>
    </>
  );
}
