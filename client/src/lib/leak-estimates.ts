import {
  LEAK_RESULT_STORAGE_KEY,
  readStoredLeakResult,
  type LeakResult,
} from "@shared/leak-engine";

export const LEAK_ESTIMATES_STORAGE_KEY = "marginmix_free_tier_leak_estimates";
type LeakEstimateStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function clearSessionLeakEstimates(
  storage: Pick<Storage, "removeItem"> = sessionStorage,
): void {
  storage.removeItem(LEAK_ESTIMATES_STORAGE_KEY);
  storage.removeItem(LEAK_RESULT_STORAGE_KEY);
}

export type LeakEstimate = {
  label: string;
  result: LeakResult;
};

export function readStoredLeakEstimates(raw: string | null): LeakEstimate[] {
  if (!raw) return [];

  try {
    const stored: unknown = JSON.parse(raw);
    if (!Array.isArray(stored)) return [];

    return stored.flatMap((entry, index) => {
      if (!entry || typeof entry !== "object") return [];
      const candidate = entry as { label?: unknown; result?: unknown };
      if (candidate.result === undefined) return [];
      const result = readStoredLeakResult(JSON.stringify(candidate.result));
      if (!result) return [];

      const label =
        typeof candidate.label === "string" && candidate.label.trim()
          ? candidate.label.trim().slice(0, 80)
          : `Engagement ${index + 1}`;

      return [{ label, result }];
    });
  } catch {
    return [];
  }
}

export function getSessionLeakEstimates(
  storage: Pick<Storage, "getItem"> = sessionStorage,
): LeakEstimate[] {
  const estimates = readStoredLeakEstimates(
    storage.getItem(LEAK_ESTIMATES_STORAGE_KEY),
  );
  if (estimates.length > 0) return estimates;

  const previousResult = readStoredLeakResult(
    storage.getItem(LEAK_RESULT_STORAGE_KEY),
  );
  return previousResult
    ? [{ label: "Engagement 1", result: previousResult }]
    : [];
}

export function saveSessionLeakEstimate(
  result: LeakResult,
  requestedLabel: string,
  storage: LeakEstimateStorage = sessionStorage,
): void {
  const existingEstimates = getSessionLeakEstimates(storage);
  const label = requestedLabel.trim().slice(0, 80) ||
    `Engagement ${existingEstimates.length + 1}`;
  const nextEstimates = [...existingEstimates, { label, result }];
  const previousEstimates = storage.getItem(LEAK_ESTIMATES_STORAGE_KEY);
  const previousResult = storage.getItem(LEAK_RESULT_STORAGE_KEY);

  try {
    storage.setItem(LEAK_ESTIMATES_STORAGE_KEY, JSON.stringify(nextEstimates));
    storage.setItem(LEAK_RESULT_STORAGE_KEY, JSON.stringify(result));
  } catch (error) {
    try {
      if (previousEstimates === null) {
        storage.removeItem(LEAK_ESTIMATES_STORAGE_KEY);
      } else {
        storage.setItem(LEAK_ESTIMATES_STORAGE_KEY, previousEstimates);
      }
      if (previousResult === null) {
        storage.removeItem(LEAK_RESULT_STORAGE_KEY);
      } else {
        storage.setItem(LEAK_RESULT_STORAGE_KEY, previousResult);
      }
    } catch {
      // Preserve the original write error; the form will explain how to retry.
    }
    throw error;
  }
}
