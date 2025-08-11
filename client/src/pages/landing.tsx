import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Shield, 
  Zap, 
  Brain,
  Target,
  Calendar,
  CreditCard,
  Smartphone,
  CheckCircle,
  ArrowRight,
  Star,
  Upload,
  Eye,
  Activity,
  Layers,
  Users,
  FileText,
  DollarSign,
  Percent,
  Globe,
  Lock,
  Sparkles,
  ChevronRight,
  PlayCircle,
  LogIn
} from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    // Use force logout login to ensure account selection
    window.location.href = "/api/force-logout-login";
  };

  const coreFeatures = [
    {
      icon: <Brain className="h-8 w-8" />,
      title: "AI-Powered Insights",
      description: "Smart transaction categorization and personalized financial recommendations powered by advanced machine learning",
      highlight: "Auto-categorizes 90%+ of transactions"
    },
    {
      icon: <BarChart3 className="h-8 w-8" />,
      title: "Executive Dashboard",
      description: "Comprehensive overview with account snapshots, spending trends, and interactive financial visualizations",
      highlight: "See your entire financial picture at a glance"
    },
    {
      icon: <CreditCard className="h-8 w-8" />,
      title: "Real Bank Integration",
      description: "Secure connection to 11,000+ banks and credit unions through Plaid for automatic transaction sync",
      highlight: "Connect in under 2 minutes"
    },
    {
      icon: <Target className="h-8 w-8" />,
      title: "Smart Budget Wizard",
      description: "AI-generated personalized budgets based on your income, expenses, and financial goals with 50/30/20 framework",
      highlight: "Creates budget in 5 simple questions"
    },
    {
      icon: <Activity className="h-8 w-8" />,
      title: "Deep Analytics",
      description: "Advanced financial analysis with spending velocity, diversity indices, cash flow patterns, and behavioral insights",
      highlight: "Institutional-grade analytics"
    },
    {
      icon: <Upload className="h-8 w-8" />,
      title: "Smart CSV Import",
      description: "Intelligent parsing of bank statements from any institution with automatic data cleaning and categorization",
      highlight: "Works with any bank's CSV format"
    }
  ];

  const advancedFeatures = [
    { icon: <Percent className="h-5 w-5" />, name: "Savings Rate Tracking" },
    { icon: <TrendingUp className="h-5 w-5" />, name: "12-Month Trend Analysis" },
    { icon: <PieChart className="h-5 w-5" />, name: "Category Spending Breakdown" },
    { icon: <Calendar className="h-5 w-5" />, name: "Monthly Budget vs Actual" },
    { icon: <Eye className="h-5 w-5" />, name: "Privacy Controls" },
    { icon: <Layers className="h-5 w-5" />, name: "Multi-Account Management" },
    { icon: <FileText className="h-5 w-5" />, name: "Transaction Search & Filter" },
    { icon: <Users className="h-5 w-5" />, name: "Merchant Analysis" },
    { icon: <DollarSign className="h-5 w-5" />, name: "Net Worth Calculation" },
    { icon: <Globe className="h-5 w-5" />, name: "Mobile-First Design" },
    { icon: <Lock className="h-5 w-5" />, name: "Bank-Level Security" },
    { icon: <Sparkles className="h-5 w-5" />, name: "Smart Notifications" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Header */}
      <header className="border-b bg-white/90 backdrop-blur-lg sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-lg">
              <BarChart3 className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                FinanceTracker
              </h1>
              <p className="text-sm text-blue-600 font-medium">AI-Powered Personal Finance</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Button 
              variant="ghost" 
              className="hidden sm:flex text-gray-600 hover:text-gray-900"
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
            >
              Features
            </Button>
            {/* Mobile Sign In Button - Always Visible */}
            <Button 
              variant="outline"
              onClick={handleLogin} 
              className="border-gray-300 text-gray-700 hover:bg-gray-50 px-3 sm:px-4 text-sm sm:text-base"
            >
              Sign In
            </Button>
            <Button 
              onClick={handleLogin} 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-300 px-4 sm:px-6 text-sm sm:text-base"
            >
              <LogIn className="mr-1 sm:mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Get Started Free</span>
              <span className="sm:hidden">Start</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50 to-indigo-50 opacity-70"></div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <Badge variant="secondary" className="mb-8 bg-gradient-to-r from-blue-100 to-purple-100 text-blue-800 border-blue-200 px-4 py-2 text-sm font-semibold shadow-sm">
            <Sparkles className="w-4 h-4 mr-2" />
            New: Deep Analytics & Real Bank Integration
          </Badge>
          
          <h1 className="text-6xl lg:text-7xl font-bold text-gray-900 mb-8 leading-tight">
            Transform Your
            <br />
            <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              Financial Future
            </span>
          </h1>
          
          <p className="text-xl lg:text-2xl text-gray-600 mb-12 max-w-4xl mx-auto leading-relaxed font-light">
            The most advanced personal finance platform with AI-powered insights, real bank integration, 
            and institutional-grade analytics. Take control of your money like never before.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-12">
            <Button 
              onClick={handleLogin}
              size="lg"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-10 py-4 text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
            >
              <PlayCircle className="mr-3 h-6 w-6" />
              Start Your Journey
            </Button>
            
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-4 text-lg font-medium border-2 hover:bg-gray-50"
            >
              See Features
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
          
          <div className="flex flex-wrap justify-center items-center space-x-8 text-sm text-gray-600">
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="font-medium">Free Forever</span>
            </div>
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="font-medium">No Credit Card</span>
            </div>
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="font-medium">Bank-Level Security</span>
            </div>
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="font-medium">11,000+ Banks</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section id="features" className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20">
            <Badge variant="outline" className="mb-4 text-blue-600 border-blue-200">
              CORE FEATURES
            </Badge>
            <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-6">
              Everything You Need for
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"> Financial Success</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Comprehensive tools powered by AI and real-time data to transform how you manage money
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {coreFeatures.map((feature, index) => (
              <Card key={index} className="border-0 shadow-xl hover:shadow-2xl transition-all duration-500 hover:scale-105 bg-gradient-to-br from-white to-gray-50 overflow-hidden group">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center mb-6 group-hover:from-blue-200 group-hover:to-purple-200 transition-all duration-300">
                      <div className="text-blue-600 group-hover:text-blue-700 transition-colors duration-300">
                        {feature.icon}
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs font-semibold">
                      {feature.highlight}
                    </Badge>
                  </div>
                  <CardTitle className="text-2xl text-gray-900 mb-3 group-hover:text-blue-900 transition-colors duration-300">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-600 leading-relaxed text-lg">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Advanced Features Grid */}
      <section className="py-24 bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4 text-purple-600 border-purple-200">
              ADVANCED CAPABILITIES
            </Badge>
            <h2 className="text-4xl font-bold text-gray-900 mb-6">
              Institutional-Grade Features
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Professional-level tools typically found only in enterprise financial software
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {advancedFeatures.map((feature, index) => (
              <div 
                key={index} 
                className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 text-center shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border border-white/50"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <div className="text-white">
                    {feature.icon}
                  </div>
                </div>
                <p className="font-semibold text-gray-900 text-sm leading-tight">
                  {feature.name}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="flex justify-center items-center space-x-2 mb-4">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-6 h-6 text-yellow-400 fill-current" />
              ))}
            </div>
            <p className="text-2xl font-bold text-gray-900 mb-2">
              Trusted by thousands of users
            </p>
            <p className="text-gray-600 text-lg">
              Join the community that's taking control of their financial future
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-8 leading-tight">
            Ready to Master Your Money?
          </h2>
          <p className="text-xl text-blue-100 mb-12 max-w-3xl mx-auto leading-relaxed">
            Join thousands who've transformed their financial lives with AI-powered insights, 
            real bank data, and professional-grade analytics. Start your journey today.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Button 
              onClick={handleLogin}
              size="lg"
              variant="secondary"
              className="bg-white text-blue-600 hover:bg-gray-100 px-10 py-4 text-xl font-bold shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-105"
            >
              <Sparkles className="mr-3 h-6 w-6" />
              Start Free Today
            </Button>
          </div>
          
          <div className="flex flex-wrap justify-center items-center space-x-8 mt-12 text-blue-100">
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-300" />
              <span className="font-medium">Setup in 2 minutes</span>
            </div>
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-300" />
              <span className="font-medium">No hidden fees</span>
            </div>
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="h-5 w-5 text-green-300" />
              <span className="font-medium">Cancel anytime</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t bg-gray-900 text-white">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-4 mb-6 md:mb-0">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <BarChart3 className="h-7 w-7 text-white" />
              </div>
              <div>
                <p className="text-xl font-bold">FinanceTracker</p>
                <p className="text-sm text-gray-400">AI-Powered Personal Finance</p>
              </div>
            </div>
            
            <div className="text-center md:text-right">
              <p className="text-sm text-gray-400 mb-2">
                © 2025 FinanceTracker. All rights reserved.
              </p>
              <p className="text-xs text-gray-500">
                Secure • Private • Professional-Grade Analytics
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}