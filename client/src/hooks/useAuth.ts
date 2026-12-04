import { useAuth as useClerkAuth, useClerk, useUser } from "@clerk/react";
import { getSafeReturnTo, getSignInUrl, getSignUpUrl } from "@/lib/auth-routes";

export function useAuth() {
  const { isLoaded, isSignedIn } = useClerkAuth();
  const { user } = useUser();
  const { signOut } = useClerk();

  const redirectToSignIn = async (_credentials?: unknown) => {
    const returnTo = getSafeReturnTo(
      window.location.href,
      window.location.origin,
    );
    window.location.assign(getSignInUrl(returnTo));
  };

  const redirectToSignUp = async (_details?: unknown) => {
    const returnTo = getSafeReturnTo(
      window.location.href,
      window.location.origin,
    );
    window.location.assign(getSignUpUrl(returnTo));
  };

  return {
    user,
    isLoading: !isLoaded,
    error: null,
    isAuthenticated: isSignedIn === true,
    login: redirectToSignIn,
    register: redirectToSignUp,
    logout: () => signOut({ redirectUrl: "/" }),
    isLoggingIn: false,
    isRegistering: false,
    isLoggingOut: false,
    loginError: null as Error | null,
    registerError: null as Error | null,
  };
}