import { useCallback, useState, useEffect } from "react";
import { usePlaidLink } from "react-plaid-link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Building2, Loader2 } from "lucide-react";

interface PlaidLinkProps {
  onSuccess?: () => void;
  variant?: "default" | "outline" | "secondary";
  size?: "sm" | "default" | "lg";
  className?: string;
  buttonText?: string;
}

export function PlaidLink({ onSuccess, variant = "default", size = "default", className, buttonText = "Connect Bank Account" }: PlaidLinkProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [shouldOpenLink, setShouldOpenLink] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createLinkTokenMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/plaid/link_token");
      return response.json();
    },
    onSuccess: (data) => {
      setLinkToken(data.link_token);
      setShouldOpenLink(true);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create link token",
        variant: "destructive",
      });
    },
  });

  const exchangeTokenMutation = useMutation({
    mutationFn: async (public_token: string) => {
      const response = await apiRequest("POST", "/api/plaid/exchange_public_token", {
        public_token,
      });
      return response.json();
    },
    onSuccess: (data) => {
      // Invalidate all relevant queries to refresh the dashboard
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/categories"] });
      toast({
        title: "Success!",
        description: `Successfully linked ${data.accounts.length} account(s) and imported transactions`,
      });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to link accounts",
        variant: "destructive",
      });
    },
  });

  const onSuccessCallback = useCallback(
    (public_token: string, metadata: any) => {
      exchangeTokenMutation.mutate(public_token);
    },
    [exchangeTokenMutation]
  );

  const onExitCallback = useCallback((err: any, metadata: any) => {
    if (err) {
      console.error("Plaid Link error:", err);
      toast({
        title: "Link Error",
        description: "Failed to connect your bank account",
        variant: "destructive",
      });
    }
  }, [toast]);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: onSuccessCallback,
    onExit: onExitCallback,
  });

  // Auto-open Link when token is ready
  useEffect(() => {
    if (shouldOpenLink && linkToken && ready) {
      setShouldOpenLink(false);
      open();
    }
  }, [shouldOpenLink, linkToken, ready, open]);

  const handleClick = () => {
    if (linkToken && ready) {
      open();
    } else if (!createLinkTokenMutation.isPending) {
      createLinkTokenMutation.mutate();
    }
  };

  const isLoading = createLinkTokenMutation.isPending || exchangeTokenMutation.isPending;

  return (
    <Button
      onClick={handleClick}
      disabled={isLoading || (!ready && !!linkToken)}
      variant={variant}
      size={size}
      className={className}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Connecting...
        </>
      ) : (
        <>
          <Building2 className="mr-2 h-4 w-4" />
          {buttonText}
        </>
      )}
    </Button>
  );
}