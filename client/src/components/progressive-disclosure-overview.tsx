import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  TrendingUp,
  TrendingDown,
  Eye,
  EyeOff,
  DollarSign,
  PieChart,
  BarChart3,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Wallet,
  Building2,
  Zap,
  Target,
  Calendar,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  ExternalLink,
  Percent,
  Clock
} from "lucide-react";
import { SyncDigest } from "./sync-digest";
import { TransactionReviewTray } from "./transaction-review-tray";
import { formatCurrency, formatDate } from "@/lib/financial-utils";
import { 
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import type { Account, Transaction } from "@shared/schema";

interface ReviewTransaction {
  transaction: {
    id: string;
    description: string;
    merchant?: string;
    amount: string;
    date: string;
    category: string;
  };
  meta: {
    confidence: string;
    needsReview: boolean;
  };
  adminCategory: {
    id: string;
    name: string;
    color: string;
  };
}

const COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

interface ProgressiveDisclosureOverviewProps {
  className?: string;
}

export default function ProgressiveDisclosureOverview({ className }: ProgressiveDisclosureOverviewProps) {
  const [showBalances, setShowBalances] = useState(true);
  const [expandedSections, setExpandedSections] = useState({
    netWorth: true,
    cashFlow: false,
    savings: true,
    transactions: true,
    budget: false
  });

  // Data fetching
  const { data: accounts = [], isLoading: accountsLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const { data: budgets = [] } = useQuery<any[]>({
    queryKey: ["/api/budgets"],
  });

  const { data: reviewTransactions = [] } = useQuery<ReviewTransaction[]>({
    queryKey: ["/api/transactions/review"],
  });

  if (accountsLoading || transactionsLoading) {
    return (
      <div className="space-y-4 p-4">
        {[...Array(5)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-24 bg-slate-100 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className={`max-w-4xl mx-auto ${className}`}>
      <div className="h-[calc(100vh-120px)] overflow-y-auto scroll-smooth">
        <div className="space-y-6 p-4 sm:p-6">
          {reviewTransactions.length > 0 && <TransactionReviewTray />}
          
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-900 dark:text-blue-100">Dashboard Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">Your financial dashboard is being updated. This is a temporary simplified view.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}