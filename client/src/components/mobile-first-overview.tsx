import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  CreditCard,
  PiggyBank,
  ArrowRight,
  ExternalLink,
  X,
  Info,
  Wifi,
  WifiOff,
  Send,
  Receipt,
  Repeat,
  Bell,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { formatCurrency, formatDate } from "@/lib/financial-utils";
import type { Transaction } from "@shared/schema";

interface SyncDigestData {
  summary: {
    newTransactions: number;
    updatedTransactions: number;
    duplicatesRemoved: number;
  };
  institutions: Array<{
    id: string;
    institutionName: string | null;
    institutionLogo?: string | null;
    status: string;
    lastSyncAt: string | null;
    lastSuccessAt: string | null;
    retryCount: number | null;
    maxRetries: number | null;
    nextRetryAt: string | null;
    errorMessage: string | null;
    newTransactionsCount: number | null;
    updatedTransactionsCount: number | null;
    duplicatesRemovedCount: number | null;
  }>;
  lastSyncAt?: string;
}

interface ApyOpportunity {
  currentApy: number;
  bestApy: number;
  monthlyImpact: number;
  offers: Array<{
    id: string;
    bank: string;
    productName: string;
    apyPct: string;
    minDeposit: string;
    productUrl: string | null;
    notes: string | null;
  }>;
  totalSavingsBalance: number;
}

interface BillsData {
  upcomingBills: Array<{
    id: string;
    name: string;
    amount: string;
    nextDueDate: string | null;
    type: string;
  }>;
  totalMonthlySubscriptions: number;
  cancelableSubscriptions: Array<{
    id: string;
    name: string;
    amount: string;
    frequency: string;
  }>;
}

interface SavingsTile {
  type: 'apy' | 'bills' | 'subscriptions';
  title: string;
  monthlyImpact: number;
  subtitle: string;
  actionText: string;
  icon: any;
  color: string;
  data: any;
}

export function MobileFirstOverview() {
  const queryClient = useQueryClient();
  const [showApyModal, setShowApyModal] = useState(false);
  const [showMoneyMoveSheet, setShowMoneyMoveSheet] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch data
  const { data: digestData, isLoading: digestLoading } = useQuery<SyncDigestData>({
    queryKey: ["/api/sync/digest"],
    refetchInterval: 30000,
  });

  const { data: apyData, isLoading: apyLoading } = useQuery<ApyOpportunity>({
    queryKey: ["/api/sync/apy-opportunities"],
  });

  const { data: billsData, isLoading: billsLoading } = useQuery<BillsData>({
    queryKey: ["/api/sync/bills-subscriptions"],
  });

  const { data: recentTransactions = [], isLoading: transactionsLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
    select: (data) => data.slice(0, 5), // Only take recent 5
  });

  // Refresh all data
  const handleRefresh = async () => {
    setIsRefreshing(true);
    toast({ title: "Refresh started...", description: "Updating your financial data" });
    
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["/api/sync/digest"] }),
      queryClient.invalidateQueries({ queryKey: ["/api/sync/apy-opportunities"] }),
      queryClient.invalidateQueries({ queryKey: ["/api/sync/bills-subscriptions"] }),
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] }),
    ]);
    
    setIsRefreshing(false);
    toast({ title: "Refresh complete", description: "Your data is up to date" });
  };

  // Log tile click events
  const logTileClick = async (tileType: string) => {
    try {
      await fetch("/api/events/tile-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tileType }),
      });
    } catch (error) {
      console.error("Failed to log tile click:", error);
    }
  };

  // Determine priority banner content
  const getPriorityBanner = () => {
    // Check for reauth needed
    const reauthInstitutions = digestData?.institutions.filter(i => i.status === "reauth_required") || [];
    if (reauthInstitutions.length > 0) {
      return {
        type: 'reauth',
        title: 'Action Required',
        subtitle: `${reauthInstitutions.length} account${reauthInstitutions.length > 1 ? 's need' : ' needs'} reconnection`,
        action: 'Fix Now',
        color: 'bg-red-50 border-red-200 text-red-800',
        icon: AlertTriangle,
        iconColor: 'text-red-500'
      };
    }

    // Check for risk day (bills due in next 3 days)
    const upcomingBills = billsData?.upcomingBills.filter(bill => {
      if (!bill.nextDueDate) return false;
      const dueDate = new Date(bill.nextDueDate);
      const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
      return dueDate <= threeDaysFromNow;
    }) || [];

    if (upcomingBills.length > 0) {
      const totalAmount = upcomingBills.reduce((sum, bill) => sum + parseFloat(bill.amount), 0);
      return {
        type: 'risk_day',
        title: 'Bills Due Soon',
        subtitle: `${formatCurrency(totalAmount)} due in next 3 days`,
        action: 'Review',
        color: 'bg-orange-50 border-orange-200 text-orange-800',
        icon: Calendar,
        iconColor: 'text-orange-500'
      };
    }

    // Default: last sync status
    const lastSync = digestData?.lastSyncAt ? new Date(digestData.lastSyncAt) : null;
    const healthySync = lastSync && (Date.now() - lastSync.getTime()) < 24 * 60 * 60 * 1000;
    
    return {
      type: 'sync_status',
      title: 'All Accounts Synced',
      subtitle: lastSync ? `Last updated ${formatDate(lastSync.toISOString())}` : 'No recent sync',
      action: '',
      color: healthySync ? 'bg-green-50 border-green-200 text-green-800' : 'bg-gray-50 border-gray-200 text-gray-600',
      icon: healthySync ? Wifi : WifiOff,
      iconColor: healthySync ? 'text-green-500' : 'text-gray-400'
    };
  };

  // Calculate savings tiles with impact sorting
  const getSavingsTiles = (): SavingsTile[] => {
    const tiles: SavingsTile[] = [];

    // APY Opportunity
    if (apyData && apyData.monthlyImpact > 0) {
      tiles.push({
        type: 'apy',
        title: 'Better APY Available',
        monthlyImpact: apyData.monthlyImpact,
        subtitle: `${apyData.bestApy.toFixed(2)}% vs ${apyData.currentApy.toFixed(2)}%`,
        actionText: 'Move Cash',
        icon: PiggyBank,
        color: 'text-green-600',
        data: apyData
      });
    }

    // Bills Optimization
    if (billsData && billsData.upcomingBills.length > 0) {
      const billsTotal = billsData.upcomingBills.reduce((sum, bill) => sum + parseFloat(bill.amount), 0);
      if (billsTotal > 0) {
        tiles.push({
          type: 'bills',
          title: 'Upcoming Bills',
          monthlyImpact: billsTotal * 0.05, // Assume 5% potential savings
          subtitle: `${billsData.upcomingBills.length} bills, ${formatCurrency(billsTotal)}`,
          actionText: 'Review',
          icon: Calendar,
          color: 'text-orange-600',
          data: billsData
        });
      }
    }

    // Subscription Optimization
    if (billsData && billsData.totalMonthlySubscriptions > 0) {
      const potentialSavings = billsData.cancelableSubscriptions.reduce(
        (sum, sub) => sum + parseFloat(sub.amount), 0
      ) * 0.3; // Assume 30% could be cancelled
      
      if (potentialSavings > 0) {
        tiles.push({
          type: 'subscriptions',
          title: 'Subscriptions',
          monthlyImpact: potentialSavings,
          subtitle: `${formatCurrency(billsData.totalMonthlySubscriptions)}/month`,
          actionText: 'Optimize',
          icon: Repeat,
          color: 'text-purple-600',
          data: billsData
        });
      }
    }

    // Sort by monthly impact (highest first)
    return tiles.sort((a, b) => b.monthlyImpact - a.monthlyImpact);
  };

  const priorityBanner = getPriorityBanner();
  const savingsTiles = getSavingsTiles();
  const isLoading = digestLoading || apyLoading || billsLoading || transactionsLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Top Bar Skeleton */}
        <div className="sticky top-0 z-50 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </div>
        
        {/* Content Skeletons */}
        <div className="px-4 py-6 space-y-6">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
          <div className="grid grid-cols-1 gap-4">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Top Bar */}
      <div className="sticky top-0 z-50 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Overview</h1>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="min-h-[44px] min-w-[44px]"
          >
            <RefreshCw className={cn("h-5 w-5", isRefreshing && "animate-spin")} />
          </Button>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* Priority Banner */}
        <Card className={cn("border-l-4", priorityBanner.color)}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <priorityBanner.icon className={cn("h-5 w-5", priorityBanner.iconColor)} />
                <div>
                  <div className="font-medium">{priorityBanner.title}</div>
                  <div className="text-sm opacity-70">{priorityBanner.subtitle}</div>
                </div>
              </div>
              {priorityBanner.action && (
                <Button 
                  size="sm"
                  className="min-h-[44px]"
                  onClick={() => {
                    if (priorityBanner.type === 'reauth') {
                      window.location.href = '/accounts';
                    } else if (priorityBanner.type === 'risk_day') {
                      setShowMoneyMoveSheet(true);
                    }
                  }}
                >
                  {priorityBanner.action}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Sync Digest */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">What Changed?</CardTitle>
            <CardDescription>
              {digestData?.lastSyncAt 
                ? `Updated ${new Date(digestData.lastSyncAt).toLocaleTimeString()}`
                : "No recent activity"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Quick Stats Chips */}
            <div className="flex flex-wrap gap-2">
              {digestData?.summary?.newTransactions && digestData.summary.newTransactions > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto px-3 py-2 min-h-[44px]"
                  onClick={() => {
                    logTileClick("new_transactions");
                    window.location.href = "/transactions?filter=new";
                  }}
                >
                  <div className="text-center">
                    <div className="font-bold text-green-600">{digestData.summary.newTransactions}</div>
                    <div className="text-xs">New</div>
                  </div>
                </Button>
              )}
              
              {digestData?.summary?.updatedTransactions && digestData.summary.updatedTransactions > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto px-3 py-2 min-h-[44px]"
                  onClick={() => {
                    logTileClick("updated_transactions");
                    window.location.href = "/transactions?filter=updated";
                  }}
                >
                  <div className="text-center">
                    <div className="font-bold text-blue-600">{digestData.summary.updatedTransactions}</div>
                    <div className="text-xs">Updated</div>
                  </div>
                </Button>
              )}
              
              {digestData?.summary?.duplicatesRemoved && digestData.summary.duplicatesRemoved > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto px-3 py-2 min-h-[44px]"
                  onClick={() => logTileClick("duplicates_removed")}
                >
                  <div className="text-center">
                    <div className="font-bold text-purple-600">{digestData.summary.duplicatesRemoved}</div>
                    <div className="text-xs">Dupes Removed</div>
                  </div>
                </Button>
              )}
            </div>

            {/* Institution Status - Only show if issues */}
            {digestData?.institutions?.some(i => i.status !== 'success') && (
              <div className="space-y-2">
                <div className="text-sm font-medium">Account Issues</div>
                {digestData?.institutions
                  .filter(i => i.status !== 'success')
                  .map((institution) => (
                    <div key={institution.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <CreditCard className="h-4 w-4" />
                        <span className="text-sm">{institution.institutionName || "Unknown"}</span>
                        <Badge 
                          variant={institution.status === 'reauth_required' ? 'destructive' : 'secondary'}
                          className="text-xs"
                        >
                          {institution.status}
                        </Badge>
                      </div>
                      <Button size="sm" variant="outline" className="min-h-[32px]">
                        Fix
                      </Button>
                    </div>
                  ))
                }
              </div>
            )}

            {/* Compliance Note */}
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex items-start space-x-2 text-xs text-gray-600 dark:text-gray-400">
                <Info className="h-3 w-3 mt-0.5 flex-shrink-0" />
                <span>
                  APY rates are variable. Bank switching recommendations are informational only. 
                  Verify rates directly with institutions.
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Savings Opportunities - Sorted by Impact */}
        {savingsTiles.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Savings Opportunities
            </h2>
            <div className="space-y-3">
              {savingsTiles.map((tile) => (
                <Card 
                  key={tile.type}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => logTileClick(tile.type)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        <div className={cn("p-2 rounded-full bg-gray-100 dark:bg-gray-800")}>
                          <tile.icon className={cn("h-5 w-5", tile.color)} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 dark:text-gray-100 truncate">
                            {tile.title}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 truncate">
                            {tile.subtitle}
                          </div>
                          <div className="text-lg font-bold text-green-600">
                            +{formatCurrency(tile.monthlyImpact)}/mo
                          </div>
                        </div>
                      </div>
                      <Button 
                        size="sm"
                        className="min-h-[44px] ml-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (tile.type === 'apy') {
                            setShowApyModal(true);
                          } else if (tile.type === 'bills') {
                            window.location.href = '/transactions?category=bills';
                          } else if (tile.type === 'subscriptions') {
                            window.location.href = '/transactions?category=subscriptions';
                          }
                        }}
                      >
                        {tile.actionText}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Recent Activity</CardTitle>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => window.location.href = '/transactions'}
                className="min-h-[44px]"
              >
                View All
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentTransactions.map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between py-2">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                      <Receipt className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 dark:text-gray-100 truncate">
                        {transaction.description}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatDate(transaction.date)}
                      </div>
                    </div>
                  </div>
                  <div className={cn(
                    "font-medium text-right",
                    parseFloat(transaction.amount) >= 0 ? "text-green-600" : "text-red-600"
                  )}>
                    {formatCurrency(Math.abs(parseFloat(transaction.amount)))}
                  </div>
                </div>
              ))}
              
              {recentTransactions.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No recent transactions
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              <Button 
                variant="outline" 
                className="h-16 flex-col space-y-1 min-h-[64px]"
                onClick={() => window.location.href = '/transfers'}
              >
                <Send className="h-5 w-5" />
                <span className="text-xs">Transfers</span>
              </Button>
              
              <Button 
                variant="outline" 
                className="h-16 flex-col space-y-1 min-h-[64px]"
                onClick={() => window.location.href = '/transactions?category=bills'}
              >
                <Calendar className="h-5 w-5" />
                <span className="text-xs">Bills</span>
              </Button>
              
              <Button 
                variant="outline" 
                className="h-16 flex-col space-y-1 min-h-[64px]"
                onClick={() => window.location.href = '/transactions?category=subscriptions'}
              >
                <Repeat className="h-5 w-5" />
                <span className="text-xs">Subscriptions</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* APY Modal */}
      {showApyModal && apyData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end sm:items-center justify-center p-4">
          <Card className="w-full max-w-md max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Move Your Cash</CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowApyModal(false)}
                  className="min-h-[44px] min-w-[44px]"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  +{formatCurrency(apyData.monthlyImpact)}/month
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Potential earnings increase
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium">Best Offers</h4>
                {apyData.offers.slice(0, 3).map((offer) => (
                  <div key={offer.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">{offer.bank}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">{offer.productName}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600">{offer.apyPct}% APY</div>
                      {offer.productUrl && (
                        <Button 
                          variant="link" 
                          size="sm" 
                          className="p-0 h-auto text-xs"
                          onClick={() => window.open(offer.productUrl!, "_blank")}
                        >
                          Learn More <ExternalLink className="w-3 h-3 ml-1" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              
              <Button 
                className="w-full min-h-[44px]"
                onClick={() => {
                  setShowApyModal(false);
                  window.location.href = '/transfers';
                }}
              >
                Go to Transfers
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Money Move Sheet for Risk Day */}
      {showMoneyMoveSheet && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end justify-center">
          <Card className="w-full max-w-md rounded-t-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Prepare for Bills</CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowMoneyMoveSheet(false)}
                  className="min-h-[44px] min-w-[44px]"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                <div className="font-medium text-orange-800 dark:text-orange-200">
                  Bills Due Soon
                </div>
                <div className="text-sm text-orange-600 dark:text-orange-300 mt-1">
                  Make sure you have enough in your checking account
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <Button 
                  className="min-h-[44px]"
                  onClick={() => {
                    setShowMoneyMoveSheet(false);
                    window.location.href = '/transfers';
                  }}
                >
                  Transfer Money
                </Button>
                <Button 
                  variant="outline"
                  className="min-h-[44px]"
                  onClick={() => {
                    setShowMoneyMoveSheet(false);
                    window.location.href = '/transactions?category=bills';
                  }}
                >
                  Review Bills
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}