const appBasePath = import.meta.env?.BASE_URL?.replace(/\/$/, "") ?? "";

export const SIGN_IN_PATH = `${appBasePath}/sign-in` || "/sign-in";
export const SIGN_UP_PATH = `${appBasePath}/sign-up` || "/sign-up";

export function getSafeReturnTo(
  href: string | null | undefined,
  origin: string,
  basePath = appBasePath,
): string | null {
  if (!href) return null;

  try {
    const destination = new URL(href, origin);
    if (destination.origin !== origin) return null;

    const normalizedBase = basePath.replace(/\/$/, "");
    if (
      normalizedBase &&
      destination.pathname !== normalizedBase &&
      !destination.pathname.startsWith(`${normalizedBase}/`)
    ) {
      return null;
    }

    const routePath = normalizedBase
      ? destination.pathname.slice(normalizedBase.length) || "/"
      : destination.pathname;
    if (
      routePath === "/auth" ||
      routePath === "/sign-in" ||
      routePath.startsWith("/sign-in/") ||
      routePath === "/sign-up" ||
      routePath.startsWith("/sign-up/")
    ) {
      return null;
    }

    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return null;
  }
}

function redirectQuery(returnTo?: string | null): string {
  if (!returnTo) return "";
  const params = new URLSearchParams({ redirect_url: returnTo });
  return `?${params.toString()}`;
}

export function getSignInUrl(returnTo?: string | null): string {
  return `${SIGN_IN_PATH}${redirectQuery(returnTo)}`;
}

export function getSignUpUrl(returnTo?: string | null): string {
  return `${SIGN_UP_PATH}${redirectQuery(returnTo)}`;
}

export function getSignInRoute(returnTo?: string | null): string {
  return `/sign-in${redirectQuery(returnTo)}`;
}
