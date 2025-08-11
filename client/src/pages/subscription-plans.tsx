import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Check, Crown, Zap, Shield, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// Initialize Stripe
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY!);

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  interval: string;
  trialDays: number;
  features: string[];
  isActive: boolean;
  sortOrder: number;
}

interface SubscriptionStatus {
  subscriptionPlan: string;
  subscriptionStatus: string;
  isTrialActive: boolean;
  trialEndsAt: string | null;
  isSubscriptionActive: boolean;
  subscriptionEndsAt: string | null;
  hasStripeSubscription: boolean;
}

export default function SubscriptionPlans() {
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  // Fetch subscription plans
  const { data: plans = [], isLoading: plansLoading } = useQuery<SubscriptionPlan[]>({
    queryKey: ['/api/subscription/plans'],
  });

  // Fetch user subscription status
  const { data: subscriptionStatus } = useQuery<SubscriptionStatus>({
    queryKey: ['/api/subscription/status'],
  });

  // Create checkout session mutation
  const createCheckoutSession = useMutation({
    mutationFn: async (planId: string) => {
      const response = await apiRequest("POST", "/api/subscription/checkout", { planId });
      return response.json();
    },
    onSuccess: async (data) => {
      const stripe = await stripePromise;
      if (stripe) {
        await stripe.redirectToCheckout({ sessionId: data.sessionId });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start checkout process",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setLoading(null);
    },
  });

  const handleSubscribe = (planId: string) => {
    setLoading(planId);
    createCheckoutSession.mutate(planId);
  };

  const isPlanActive = (planName: string) => {
    return subscriptionStatus?.subscriptionPlan === planName.toLowerCase();
  };

  const getSubscriptionStatusText = () => {
    if (!subscriptionStatus) return null;
    
    if (subscriptionStatus.isTrialActive) {
      const trialEnd = new Date(subscriptionStatus.trialEndsAt!);
      const daysLeft = Math.ceil((trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      return (
        <Badge variant="secondary" className="mb-4">
          <Sparkles className="w-3 h-3 mr-1" />
          {daysLeft} days left in trial
        </Badge>
      );
    }
    
    if (subscriptionStatus.isSubscriptionActive) {
      return (
        <Badge variant="default" className="mb-4">
          <Crown className="w-3 h-3 mr-1" />
          Active Subscription
        </Badge>
      );
    }
    
    return null;
  };

  if (plansLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const freePlan = plans.find(p => p.name.toLowerCase() === 'free');
  const proPlan = plans.find(p => p.name.toLowerCase() === 'pro');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          {getSubscriptionStatusText()}
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Transform your financial data into actionable insights with our comprehensive analytics platform
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Free Plan */}
          {freePlan && (
            <Card className="relative border-2 border-gray-200 dark:border-gray-700">
              <CardHeader className="text-center pb-8">
                <div className="mx-auto w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <CardTitle className="text-2xl font-bold">{freePlan.name}</CardTitle>
                <CardDescription className="text-lg">{freePlan.description}</CardDescription>
                <div className="pt-4">
                  <span className="text-4xl font-bold text-gray-900 dark:text-white">
                    ${freePlan.price}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 ml-2">
                    /{freePlan.interval}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 mb-8">
                  {freePlan.features.map((feature, index) => (
                    <li key={index} className="flex items-center text-sm">
                      <Check className="w-4 h-4 text-green-500 mr-3 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full"
                  disabled={isPlanActive('free')}
                >
                  {isPlanActive('free') ? 'Current Plan' : 'Get Started Free'}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Pro Plan */}
          {proPlan && (
            <Card className="relative border-2 border-blue-500 dark:border-blue-400 shadow-2xl transform scale-105">
              {/* Most Popular Badge */}
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-1">
                  <Crown className="w-3 h-3 mr-1" />
                  Most Popular
                </Badge>
              </div>

              <CardHeader className="text-center pb-8">
                <div className="mx-auto w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-2xl font-bold">{proPlan.name}</CardTitle>
                <CardDescription className="text-lg">{proPlan.description}</CardDescription>
                <div className="pt-4">
                  <span className="text-4xl font-bold text-gray-900 dark:text-white">
                    ${proPlan.price}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 ml-2">
                    /{proPlan.interval}
                  </span>
                </div>
                {proPlan.trialDays > 0 && (
                  <p className="text-sm text-blue-600 dark:text-blue-400 font-medium mt-2">
                    {proPlan.trialDays}-day free trial
                  </p>
                )}
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 mb-8">
                  {proPlan.features.map((feature, index) => (
                    <li key={index} className="flex items-center text-sm">
                      <Check className="w-4 h-4 text-green-500 mr-3 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  size="lg"
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  disabled={loading === proPlan.id || isPlanActive('pro')}
                  onClick={() => handleSubscribe(proPlan.id)}
                >
                  {loading === proPlan.id ? (
                    <div className="flex items-center">
                      <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                      Processing...
                    </div>
                  ) : isPlanActive('pro') ? (
                    'Current Plan'
                  ) : (
                    `Start ${proPlan.trialDays}-Day Free Trial`
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        <Separator className="my-12" />

        {/* Features Comparison */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-8">
            Why Choose Pro?
          </h2>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Smart AI Categorization</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Advanced machine learning automatically categorizes transactions with high accuracy
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Unlimited History</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Access 2 years of transaction history and connect unlimited bank accounts
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Advanced Analytics</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Deep financial insights with custom reports and investment tracking
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}