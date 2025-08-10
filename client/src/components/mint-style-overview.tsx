import { MobileFirstOverview } from "./mobile-first-overview";

interface MintStyleOverviewProps {
  className?: string;
}

export default function MintStyleOverview({ className }: MintStyleOverviewProps) {
  // Use mobile-first overview for better UX
  return <MobileFirstOverview />;
}