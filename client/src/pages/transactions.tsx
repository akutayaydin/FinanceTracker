import Header from "@/components/header";
import TransactionsTable from "@/components/transactions-table";

export default function Transactions() {
  return (
    <>
      <Header 
        title="Transactions"
        subtitle="View and manage all your transactions"
      />
      <main className="flex-1 p-6 overflow-auto">
        <TransactionsTable showFilters />
      </main>
    </>
  );
}
