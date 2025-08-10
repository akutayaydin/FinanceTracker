import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Database, RefreshCw, Upload } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/financial-utils";

export default function UploadedDataPage() {
  const { data: transactions = [], isLoading, error, refetch } = useQuery<any[]>({
    queryKey: ["/api/transactions"],
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: true,
  });

  const handleRefresh = () => {
    refetch();
  };

  // Sort transactions by date (newest first)
  const sortedTransactions = Array.isArray(transactions) ? 
    [...transactions].sort((a: any, b: any) => 
      new Date(b.date || b.created_at).getTime() - new Date(a.date || a.created_at).getTime()
    ) : [];

  return (
    <div className="p-4 sm:p-6 space-y-6 pt-16 md:pt-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Uploaded Transaction Data</h1>
          <p className="text-gray-600">Direct view of all imported CSV data</p>
        </div>
        <Button onClick={handleRefresh} variant="outline" className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh Data
        </Button>
      </div>

      {/* Status Card */}
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="text-blue-800 flex items-center gap-2">
            <Database className="h-5 w-5" />
            Data Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between">
                <span>Total Transactions:</span>
                <span className="font-semibold">{Array.isArray(transactions) ? transactions.length : 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Loading:</span>
                <span className="font-semibold">{isLoading ? 'Yes' : 'No'}</span>
              </div>
            </div>
            <div>
              <div className="flex justify-between">
                <span>Error:</span>
                <span className="font-semibold">{error ? 'Yes' : 'No'}</span>
              </div>
              <div className="flex justify-between">
                <span>Last Updated:</span>
                <span className="font-semibold">{new Date().toLocaleTimeString()}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 p-3 bg-yellow-100 border border-yellow-300 rounded">
            <p className="text-sm text-yellow-800 font-medium">
              Debug Info: API returns {Array.isArray(transactions) ? transactions.length : 0} transactions.
              Database logs show 1,480+ total transactions but filtering by user ID may be the issue.
            </p>
            <p className="text-xs text-yellow-700 mt-1">
              Check browser console for "Transactions API: Returning X transactions for user Y" messages.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Recent Transactions Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Latest 10 Transactions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading transactions...</div>
          ) : error ? (
            <div className="text-center py-8 text-red-600">
              Error loading transactions: {String(error)}
            </div>
          ) : !Array.isArray(transactions) || transactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No transactions found</p>
              <p className="text-sm">Upload CSV files to see data here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedTransactions.slice(0, 10).map((tx: any, index: number) => (
                <div key={tx.id || index} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{tx.description}</h4>
                      <p className="text-sm text-gray-600">{tx.merchant || 'No merchant'}</p>
                    </div>
                    <div className="text-right">
                      <div className={`font-semibold ${
                        tx.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(parseFloat(tx.amount || 0))}
                      </div>
                      <div className="text-sm text-gray-500">{tx.type}</div>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>{formatDate(tx.date || tx.created_at)}</span>
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                      {tx.category || 'Uncategorized'}
                    </span>
                  </div>
                  {tx.account && (
                    <div className="text-xs text-gray-400 mt-1">
                      Account: {tx.account}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Full Data Table */}
      {Array.isArray(transactions) && transactions.length > 10 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              All Transactions ({Array.isArray(transactions) ? transactions.length : 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-2 border">Date</th>
                    <th className="text-left p-2 border">Description</th>
                    <th className="text-left p-2 border">Amount</th>
                    <th className="text-left p-2 border">Category</th>
                    <th className="text-left p-2 border">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTransactions.map((tx: any, index: number) => (
                    <tr key={tx.id || index} className="hover:bg-gray-50">
                      <td className="p-2 border text-sm">{formatDate(tx.date || tx.created_at)}</td>
                      <td className="p-2 border text-sm font-medium">{tx.description}</td>
                      <td className={`p-2 border text-sm font-semibold ${
                        tx.type === 'income' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {tx.type === 'income' ? '+' : ''}{formatCurrency(parseFloat(tx.amount || 0))}
                      </td>
                      <td className="p-2 border text-sm">
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                          {tx.category || 'Uncategorized'}
                        </span>
                      </td>
                      <td className="p-2 border text-sm capitalize">{tx.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}