import type { NextFunction, Request, Response } from "express";

/**
 * API errors use one response contract:
 * { error: { code: string, message: string, details?: unknown } }
 * Keep success payloads independent from this envelope.
 */
export function sendApiError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  res.status(status).json({
    error: {
      code,
      message,
      ...(details === undefined ? {} : { details }),
    },
  });
}

export function requestErrorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const status = err.status || err.statusCode || 500;
  console.error("Unhandled request error:", err);
  if (res.headersSent) return;

  if (req.path.startsWith("/api/") || req.path === "/api") {
    const isMalformedJson = err.type === "entity.parse.failed";
    const code = status === 413
      ? "REQUEST_TOO_LARGE"
      : status >= 500
        ? "INTERNAL_SERVER_ERROR"
        : "INVALID_REQUEST";
    sendApiError(
      res,
      status,
      code,
      isMalformedJson
        ? "Request body must contain valid JSON."
        : status >= 500
          ? "Internal Server Error"
          : err.message || "Invalid request",
    );
    return;
  }

  res.status(status).json({ message: status >= 500 ? "Internal Server Error" : err.message });
}
