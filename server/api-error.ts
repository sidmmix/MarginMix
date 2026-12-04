import type { Response } from "express";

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
