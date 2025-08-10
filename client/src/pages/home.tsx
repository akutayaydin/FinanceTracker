import Header from "@/components/header";
import EnhancedAnalytics from "@/components/enhanced-analytics";
import TransactionsTable from "@/components/transactions-table";
import { Button } from "@/components/ui/button";
import { LogOut, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const { user } = useAuth();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <>
      <Header 
        title={`Welcome back${user?.username ? `, ${user.username}` : ''}!`}
        subtitle="Your personalized financial dashboard with smart analytics"
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <User className="w-4 h-4" />
            {user?.email || user?.username || 'User'}
          </div>
          <Button variant="outline" onClick={handleLogout} className="flex items-center gap-2">
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
      </Header>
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