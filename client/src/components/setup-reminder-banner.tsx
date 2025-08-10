import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { X, Settings } from "lucide-react";
import { useState } from "react";

interface SetupReminderBannerProps {
  onFinishSetup: () => void;
}

export function SetupReminderBanner({ onFinishSetup }: SetupReminderBannerProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <Alert className="border-blue-200 bg-blue-50 mx-4 mt-4 mb-2">
      <Settings className="h-4 w-4 text-blue-600" />
      <AlertDescription className="flex items-center justify-between">
        <span className="text-blue-800">
          Complete your setup to see all your spending and budgets.
        </span>
        <div className="flex items-center space-x-2">
          <Button
            size="sm"
            onClick={onFinishSetup}
            className="bg-blue-600 hover:bg-blue-700 text-white h-8"
          >
            Finish Setup
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVisible(false)}
            className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-100"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}