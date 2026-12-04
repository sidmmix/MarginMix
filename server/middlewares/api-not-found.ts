import type { Request, Response } from "express";
import { sendApiError } from "../api-error";

export function apiNotFoundMiddleware(req: Request, res: Response): void {
  sendApiError(
    res,
    404,
    "API_NOT_FOUND",
    "API endpoint not found. Check the URL and HTTP method, then try again.",
    { path: `${req.baseUrl}${req.path}`, method: req.method },
  );
}
