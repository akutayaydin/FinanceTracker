import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  PieChart, 
  Upload, 
  Shield, 
  BarChart3, 
  Target,
  Mail,
  LogIn
} from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <header className="p-6 border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <BarChart3 className="h-8 w-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">FinanceTracker</h1>
          </div>
          <Button onClick={handleLogin} className="flex items-center gap-2">
            <LogIn className="w-4 h-4" />
            Sign in with Gmail
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {/* Hero Section */}
        <div className="text-center py-16">
          <Badge variant="secondary" className="mb-4">
            Smart Financial Analytics
          </Badge>
          <h2 className="text-5xl font-bold text-slate-900 dark:text-white mb-6">
            Take Control of Your
            <span className="text-blue-600"> Financial Future</span>
          </h2>
          <p className="text-xl text-slate-600 dark:text-slate-300 mb-8 max-w-3xl mx-auto">
            Upload your transaction data and get intelligent insights with advanced categorization, 
            profit/loss calculations, and beautiful visualizations that exclude transfers and debt payments.
          </p>
          <div className="flex gap-4 justify-center">
            <Button onClick={handleLogin} size="lg" className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Get Started with Gmail
            </Button>
            <Button variant="outline" size="lg">
              Learn More
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <Upload className="h-12 w-12 text-blue-600 mb-4" />
              <CardTitle>Easy Data Import</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-300">
                Simply drag and drop your CSV files. Our smart parser automatically categorizes 
                transactions with proper ledger types.
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <PieChart className="h-12 w-12 text-green-600 mb-4" />
              <CardTitle>Smart Classification</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-300">
                Advanced categorization system that distinguishes between expenses, income, 
                transfers, and debt payments for accurate P&L calculations.
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <TrendingUp className="h-12 w-12 text-purple-600 mb-4" />
              <CardTitle>Accurate Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-300">
                Get true profit/loss insights that exclude transfers between accounts 
                and properly account for debt principal vs interest.
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <Target className="h-12 w-12 text-orange-600 mb-4" />
              <CardTitle>Budget & Goals</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-300">
                Set spending budgets and savings goals. Track your progress with 
                visual indicators and actionable insights.
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <BarChart3 className="h-12 w-12 text-red-600 mb-4" />
              <CardTitle>Beautiful Charts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-300">
                Interactive visualizations showing spending trends, category breakdowns, 
                and financial patterns over time.
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <Shield className="h-12 w-12 text-indigo-600 mb-4" />
              <CardTitle>Secure & Private</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-600 dark:text-slate-300">
                Your financial data is encrypted and stored securely. Sign in with 
                your Gmail account for quick and safe access.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl shadow-lg">
          <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
            Ready to Master Your Finances?
          </h3>
          <p className="text-lg text-slate-600 dark:text-slate-300 mb-8">
            Join thousands of users who have taken control of their financial future
          </p>
          <Button onClick={handleLogin} size="lg" className="flex items-center gap-2 mx-auto">
            <Mail className="w-5 h-5" />
            Sign Up with Gmail - It's Free
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-16 py-8 border-t bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-slate-600 dark:text-slate-300">
            © 2024 FinanceTracker. Built with advanced transaction classification technology.
          </p>
        </div>
      </footer>
    </div>
  );
}