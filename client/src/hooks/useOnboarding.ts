import { useQuery } from "@tanstack/react-query";

interface User {
  id: string;
  email: string;
  onboardingCompleted?: boolean;
}

export function useOnboarding() {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/auth/user"],
  });

  return {
    shouldShowOnboarding: user && !user.onboardingCompleted,
    isLoading
  };
}