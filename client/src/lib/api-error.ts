export function getApiErrorMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const error = (payload as { error?: unknown }).error;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }

  // Keep clients tolerant of older responses during a rolling release.
  const legacyMessage = (payload as { message?: unknown }).message;
  return typeof legacyMessage === "string" ? legacyMessage : undefined;
}
