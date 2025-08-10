import Header from "@/components/header";
import EnhancedAnalytics from "@/components/enhanced-analytics";
import TransactionsTable from "@/components/transactions-table";

export default function Dashboard() {
  return (
    <>
      <Header 
        title="Enhanced Financial Dashboard"
        subtitle="Smart categorization with ledger types - proper P&L excluding transfers"
      />
      <main className="flex-1 p-6 overflow-auto">
        {/* Enhanced Analytics with Ledger Types */}
        <EnhancedAnalytics />

        {/* Recent Transactions */}
        <div className="mt-8">
          <TransactionsTable limit={10} />
        </div>
      </main>
    </>
  );
}
