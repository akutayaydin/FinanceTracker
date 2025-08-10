import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { 
  Upload, 
  BarChart3, 
  List, 
  PieChart,
  Target,
  FileText, 
  Settings, 
  TrendingUp,
  LogOut,
  Menu,
  X,
  Building,
  CreditCard,
  Zap,
  Home,
  ArrowRight,
  RefreshCw
} from "lucide-react";

const navigation = [
  { 
    name: "Overview", 
    href: "/dashboard", 
    icon: Home, 
    description: "Financial summary & insights" 
  },
  { 
    name: "Connected Accounts", 
    href: "/accounts", 
    icon: Building, 
    description: "Bank & credit card accounts",
    badge: "Plaid Sync"
  },
  { 
    name: "Transactions", 
    href: "/transactions", 
    icon: CreditCard, 
    description: "All transactions & categorization",
    badge: "Smart Auto-Cat"
  },
  { 
    name: "Budget Wizard", 
    href: "/budgets", 
    icon: PieChart, 
    description: "AI-generated personalized budgets" 
  },
  { 
    name: "Upload Data", 
    href: "/upload", 
    icon: Upload, 
    description: "Import CSV files" 
  },
  { 
    name: "Uploaded Data", 
    href: "/uploaded-data", 
    icon: List, 
    description: "View imported CSV transactions",
    badge: "Debug View"
  },
  { 
    name: "Financial Goals", 
    href: "/goals", 
    icon: Target, 
    description: "Savings & spending targets" 
  },
  { 
    name: "Reports", 
    href: "/reports", 
    icon: FileText, 
    description: "Detailed analytics & exports" 
  },
  { 
    name: "Settings", 
    href: "/settings", 
    icon: Settings, 
    description: "App preferences & account" 
  },
];

export default function Sidebar() {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    window.location.href = '/api/logout';
  };

  // Quick action handlers
  const syncAllMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/accounts/sync-all', { 
        method: 'POST',
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to sync accounts');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Accounts Synced",
        description: `Updated ${data.syncedAccounts} accounts with latest transactions.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
    },
    onError: () => {
      toast({
        title: "Sync Failed",
        description: "Unable to sync accounts. Please try again.",
        variant: "destructive",
      });
    }
  });

  const recategorizeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/transactions/recategorize', { 
        method: 'POST',
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to recategorize transactions');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Auto-Categorization Complete",
        description: `Updated ${data.updatedCount} transactions with smart categories.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
    },
    onError: () => {
      toast({
        title: "Categorization Failed",
        description: "Unable to auto-categorize transactions. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Mobile menu button
  const MobileMenuButton = () => (
    <Button
      variant="ghost"
      size="sm"
      className="md:hidden fixed top-4 left-4 z-50 bg-white shadow-md"
      onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
    >
      {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
    </Button>
  );

  // Sidebar content
  const SidebarContent = () => (
    <>
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-financial-primary rounded-lg flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">FinanceTracker</h1>
            <p className="text-xs text-slate-500 mt-1">AI-Powered Personal Finance</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4">
        <ul className="space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (location === "/" && item.href === "/dashboard");
            return (
              <li key={item.name}>
                <Link 
                  href={item.href} 
                  className={cn(
                    "flex items-start space-x-3 px-3 py-3 rounded-lg transition-all duration-200 group",
                    isActive 
                      ? "bg-financial-primary text-white shadow-sm" 
                      : "text-slate-700 hover:bg-slate-100 hover:shadow-sm"
                  )}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium truncate">{item.name}</span>
                      {item.badge && (
                        <span className={cn(
                          "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium",
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-blue-100 text-blue-800"
                        )}>
                          <Zap className="w-3 h-3 mr-1" />
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className={cn(
                      "text-xs mt-1 truncate",
                      isActive ? "text-white/80" : "text-slate-500"
                    )}>
                      {item.description}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        
        {/* Quick Actions */}
        <div className="mt-6 pt-6 border-t border-slate-200">
          <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">Quick Actions</h3>
          <div className="space-y-2">
            <button 
              onClick={() => syncAllMutation.mutate()}
              disabled={syncAllMutation.isPending}
              className="flex items-center space-x-2 px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors w-full text-left disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={cn("w-4 h-4", syncAllMutation.isPending && "animate-spin")} />
              <span>{syncAllMutation.isPending ? 'Syncing...' : 'Sync All Accounts'}</span>
            </button>
            <button 
              onClick={() => recategorizeMutation.mutate()}
              disabled={recategorizeMutation.isPending}
              className="flex items-center space-x-2 px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors w-full text-left disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Zap className={cn("w-4 h-4", recategorizeMutation.isPending && "animate-pulse")} />
              <span>{recategorizeMutation.isPending ? 'Processing...' : 'Auto-Categorize'}</span>
            </button>
            
            {/* Logout button integrated into quick actions */}
            <div className="pt-3 mt-4 border-t border-slate-200">
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 px-3 py-2 text-xs text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors w-full text-left font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </>
  );

  return (
    <>
      <MobileMenuButton />
      
      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Desktop sidebar */}
      <div className="hidden md:flex bg-white w-64 border-r border-slate-200 flex-col">
        <SidebarContent />
      </div>

      {/* Mobile sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-300 ease-in-out md:hidden",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <SidebarContent />
      </div>
    </>
  );
}
