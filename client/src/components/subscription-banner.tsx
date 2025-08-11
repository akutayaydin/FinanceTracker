import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Crown, Sparkles, ArrowRight, X } from "lucide-react";
import { useState } from "react";

interface SubscriptionStatus {
  subscriptionPlan: string;
  subscriptionStatus: string;
  isTrialActive: boolean;
  trialEndsAt: string | null;
  isSubscriptionActive: boolean;
  subscriptionEndsAt: string | null;
}

export function SubscriptionBanner() {
  const [isDismissed, setIsDismissed] = useState(false);
  
  // Fetch subscription status
  const { data: status } = useQuery<SubscriptionStatus>({
    queryKey: ['/api/subscription/status'],
  });

  // Don't show banner if user is already on Pro or has dismissed it
  if (isDismissed || !status || (status.subscriptionPlan === 'pro' && status.isSubscriptionActive)) {
    return null;
  }

  // Show trial banner if user is in trial
  if (status.isTrialActive && status.trialEndsAt) {
    const trialEnd = new Date(status.trialEndsAt);
    const daysLeft = Math.ceil((trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    
    if (daysLeft > 0) {
      return (
        <Card className="mb-6 border-blue-200 dark:border-blue-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/50 dark:to-indigo-950/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="secondary" className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300">
                      <Crown className="w-3 h-3 mr-1" />
                      Pro Trial
                    </Badge>
                    <span className="text-sm font-medium">
                      {daysLeft} day{daysLeft !== 1 ? 's' : ''} left
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Enjoying Pro features? Upgrade now to continue unlimited access after your trial ends.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" asChild>
                  <a href="/subscription/plans">
                    Upgrade Now
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsDismissed(true)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }
  }

  // Show upgrade banner for free users
  if (status.subscriptionPlan === 'free') {
    return (
      <Card className="mb-6 border-yellow-200 dark:border-yellow-800 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-950/50 dark:to-orange-950/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-full flex items-center justify-center">
                <Crown className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="border-yellow-400 text-yellow-700 dark:text-yellow-300">
                    Free Plan
                  </Badge>
                  <span className="text-sm font-medium">
                    Upgrade to Pro
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Unlock unlimited accounts, 2-year history, AI categorization, and advanced analytics.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" asChild>
                <a href="/subscription/plans">
                  Start Free Trial
                  <ArrowRight className="w-3 h-3 ml-1" />
                </a>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsDismissed(true)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}