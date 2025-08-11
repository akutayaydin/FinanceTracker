import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  DollarSign,
  Zap,
  Home,
  ArrowRight,
  RefreshCw,
  User,
  Mail,
  Shield,
  Activity,
  Tag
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
    description: "Bank & credit card accounts"
  },
  { 
    name: "Transactions", 
    href: "/transactions", 
    icon: DollarSign, 
    description: "All transactions & categorization"
  },
  { 
    name: "Budget Wizard", 
    href: "/budgets", 
    icon: PieChart, 
    description: "AI-generated personalized budgets" 
  },
  { 
    name: "Bills & Subscriptions", 
    href: "/bills", 
    icon: Zap, 
    description: "Recurring payments & subscriptions" 
  },
  { 
    name: "Financial Health", 
    href: "/health", 
    icon: Activity, 
    description: "Complete financial wellness analysis" 
  },
  { 
    name: "Upload Data", 
    href: "/upload", 
    icon: Upload, 
    description: "Import CSV files" 
  },
  { 
    name: "Financial Goals", 
    href: "/goals", 
    icon: Target, 
    description: "Savings & spending targets" 
  },
  { 
    name: "Categories", 
    href: "/categories", 
    icon: Tag, 
    description: "Manage spending categories & preferences" 
  },
  { 
    name: "Reports", 
    href: "/reports", 
    icon: FileText, 
    description: "Detailed analytics & exports" 
  },
  { 
    name: "Billing", 
    href: "/billing", 
    icon: CreditCard, 
    description: "Subscription & payment settings" 
  },
  { 
    name: "Settings", 
    href: "/settings", 
    icon: Settings, 
    description: "App preferences & account" 
  },
];

const adminNavigation = [
  {
    name: "Admin Panel",
    href: "/admin",
    icon: Shield,
    description: "System administration & user management"
  },
];

interface SidebarProps {
  isMobileMenuOpen?: boolean;
  setIsMobileMenuOpen?: (open: boolean) => void;
}

export default function Sidebar({ isMobileMenuOpen = false, setIsMobileMenuOpen }: SidebarProps) {
  const [location] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch current user data
  const { data: user } = useQuery<{
    id: string;
    email: string;
    name?: string;
    avatar?: string;
    isAdmin?: boolean;
  }>({
    queryKey: ["/api/auth/user"],
  });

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

  const handleMobileMenuToggle = () => {
    if (setIsMobileMenuOpen) {
      setIsMobileMenuOpen(!isMobileMenuOpen);
    }
  };

  // Sidebar content
  const SidebarContent = () => (
    <>
      {/* User Profile Section */}
      <div className="p-4 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold text-slate-900">FinanceTracker</h1>
            <p className="text-xs text-slate-500">AI-Powered Personal Finance</p>
          </div>
        </div>
        
        {/* User Profile Card */}
        {user && (
          <div className="bg-white rounded-lg p-3 shadow-sm border">
            <div className="flex items-center space-x-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="bg-blue-100 text-blue-600 text-sm font-medium">
                  {user.name ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase() : 
                   user.email ? user.email[0].toUpperCase() : 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {user.name || 'User'}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {user.email}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <nav className="flex-1 p-3 sm:p-4 overflow-y-auto">
        <ul className="space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (location === "/" && item.href === "/dashboard");
            return (
              <li key={item.name}>
                <Link 
                  href={item.href} 
                  className={cn(
                    "flex items-start space-x-3 px-3 py-2.5 sm:py-3 rounded-lg transition-all duration-200 group touch-manipulation",
                    isActive 
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-slate-700 hover:bg-slate-100 hover:shadow-sm active:bg-slate-200"
                  )}
                  onClick={() => setIsMobileMenuOpen?.(false)}
                >
                  <item.icon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium truncate">{item.name}</span>
                    </div>
                    <p className={cn(
                      "text-xs mt-0.5 truncate hidden sm:block",
                      isActive ? "text-white/80" : "text-slate-500"
                    )}>
                      {item.description}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
          
          {/* Admin Navigation - Only for admin users */}
          {user?.isAdmin && adminNavigation.map((item) => {
            const isActive = location === item.href;
            return (
              <li key={item.name} className="border-t border-slate-200 pt-2 mt-2">
                <Link 
                  href={item.href} 
                  className={cn(
                    "flex items-start space-x-3 px-3 py-2.5 sm:py-3 rounded-lg transition-all duration-200 group touch-manipulation",
                    isActive 
                      ? "bg-red-600 text-white shadow-sm" 
                      : "text-slate-700 hover:bg-red-50 hover:text-red-700 hover:shadow-sm active:bg-red-100"
                  )}
                  onClick={() => setIsMobileMenuOpen?.(false)}
                >
                  <item.icon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium truncate">{item.name}</span>
                    </div>
                    <p className={cn(
                      "text-xs mt-0.5 truncate hidden sm:block",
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
        <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-slate-200">
          <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3 px-1">Quick Actions</h3>
          <div className="space-y-1.5">
            <button 
              onClick={() => syncAllMutation.mutate()}
              disabled={syncAllMutation.isPending}
              className="flex items-center space-x-2 px-3 py-2.5 text-xs sm:text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors w-full text-left disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
            >
              <RefreshCw className={cn("w-4 h-4", syncAllMutation.isPending && "animate-spin")} />
              <span>{syncAllMutation.isPending ? 'Syncing...' : 'Sync All Accounts'}</span>
            </button>
            <button 
              onClick={() => recategorizeMutation.mutate()}
              disabled={recategorizeMutation.isPending}
              className="flex items-center space-x-2 px-3 py-2.5 text-xs sm:text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors w-full text-left disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
            >
              <Zap className={cn("w-4 h-4", recategorizeMutation.isPending && "animate-pulse")} />
              <span>{recategorizeMutation.isPending ? 'Processing...' : 'Auto-Categorize'}</span>
            </button>
          </div>
        </div>

        {/* User Actions at Bottom */}
        <div className="mt-4 pt-4 border-t border-slate-200">
          <div className="space-y-1.5">
            <Link 
              href="/settings"
              className="flex items-center space-x-2 px-3 py-2.5 text-xs sm:text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors w-full text-left touch-manipulation"
              onClick={() => setIsMobileMenuOpen?.(false)}
            >
              <Settings className="w-4 h-4" />
              <span>Account Settings</span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-3 py-2.5 text-xs sm:text-sm text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors w-full text-left font-medium touch-manipulation"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );

  return (
    <>
      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen?.(false)}
        />
      )}

      {/* Desktop sidebar */}
      <div className="hidden md:flex bg-white w-64 lg:w-72 border-r border-slate-200 flex-col min-h-screen">
        <SidebarContent />
      </div>

      {/* Mobile sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 sm:w-80 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-300 ease-in-out md:hidden shadow-xl",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <SidebarContent />
      </div>
    </>
  );
}
