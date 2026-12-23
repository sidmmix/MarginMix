/** Prefer the Neon URL the app requires at startup, then fall back to DATABASE_URL. */
export function resolveDatabaseUrl(): string {
  const url = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "NEON_DATABASE_URL or DATABASE_URL must be set. Did you forget to provision a database?",
    );
  }
  return url;
}
