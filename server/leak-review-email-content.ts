import {
  formatCurrency,
  SCOPE_BILLED_LABELS,
  SCOPE_MOVE_LABELS,
  type LeakCurrency,
  type ScopeBilled,
  type ScopeMove,
  type HoursTracked,
  computeLeak,
} from "../shared/leak-engine";
import {
  leakEstimateMethodologyCopy,
  leakEstimateSensitivityCopy,
} from "../shared/leak-engine/methodology-copy";

export type LeakReviewEngagementSummary = {
  currency: LeakCurrency;
  fee: number;
  months: number;
  fte: number;
  staffcost: number;
  targetMarginPercent: number;
  exposureLow: number;
  exposureHigh: number;
  scopemove: ScopeMove;
  scopebilled: ScopeBilled;
  hourstracked: HoursTracked;
};

const emailParagraphStyle =
  "margin: 0 0 10px; font-family: Arial, Helvetica, sans-serif; font-size: 15px; line-height: 1.6; overflow-wrap: anywhere; word-break: break-word; word-wrap: break-word;";

function escapeHtml(value: string | number): string {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export function buildLeakReviewEngagementRows(
  engagement: LeakReviewEngagementSummary,
): string {
  const amount = (value: number) =>
    escapeHtml(formatCurrency(value, engagement.currency, { decimals: 2 }));
  const estimate = computeLeak({
    currency: engagement.currency,
    fee: engagement.fee,
    months: engagement.months,
    fte: engagement.fte,
    staffcost: engagement.staffcost,
    targetMarginPercent: engagement.targetMarginPercent,
    scopemove: engagement.scopemove,
    scopebilled: engagement.scopebilled,
    hourstracked: engagement.hourstracked,
  });
  const hoursTrackedLabel = {
    yes: "Tracked",
    partly: "Partly tracked",
    no: "Not tracked",
  }[engagement.hourstracked];

  return `
    <p style="${emailParagraphStyle}"><strong>Fee for entered period:</strong> ${amount(engagement.fee)}</p>
    <p style="${emailParagraphStyle}"><strong>Period:</strong> ${escapeHtml(engagement.months)} months</p>
    <p style="${emailParagraphStyle}"><strong>Team size:</strong> ${escapeHtml(engagement.fte)} FTE</p>
    <p style="${emailParagraphStyle}"><strong>Staff cost for entered period:</strong> ${amount(engagement.staffcost)}</p>
    <p style="${emailParagraphStyle}"><strong>Target margin:</strong> ${escapeHtml(engagement.targetMarginPercent)}%</p>
    <p style="${emailParagraphStyle}"><strong>Delivery exposure contribution:</strong> ${amount(estimate.deliveryleak)}</p>
    <p style="${emailParagraphStyle}"><strong>Scope exposure contribution (midpoint):</strong> ${amount(estimate.scopeleak)}</p>
    <p style="${emailParagraphStyle}"><strong>Indicative exposure range:</strong> ${amount(engagement.exposureLow)} to ${amount(engagement.exposureHigh)}</p>
    <p style="${emailParagraphStyle}"><strong>Scope movement:</strong> ${escapeHtml(SCOPE_MOVE_LABELS[engagement.scopemove])}</p>
    <p style="${emailParagraphStyle}"><strong>Scope billing status:</strong> ${escapeHtml(SCOPE_BILLED_LABELS[engagement.scopebilled])}</p>
    <p style="${emailParagraphStyle}"><strong>Hours tracking:</strong> ${escapeHtml(hoursTrackedLabel)}</p>
    <h3 style="margin: 20px 0 8px; font-family: Arial, Helvetica, sans-serif; font-size: 17px; line-height: 1.4;">Estimate assumptions</h3>
    <p style="${emailParagraphStyle}">${escapeHtml(leakEstimateMethodologyCopy.model)}</p>
    <p style="${emailParagraphStyle}">${escapeHtml(leakEstimateMethodologyCopy.scope)}</p>
    <p style="${emailParagraphStyle}">${escapeHtml(leakEstimateMethodologyCopy.combined)}</p>
    <p style="${emailParagraphStyle}">${escapeHtml(leakEstimateSensitivityCopy(engagement.hourstracked))}</p>
    <p style="${emailParagraphStyle}">${escapeHtml(leakEstimateMethodologyCopy.period)}</p>
    <p style="${emailParagraphStyle}">${escapeHtml(leakEstimateMethodologyCopy.limits)}</p>
  `;
}

export function buildLeakReviewEngagementText(
  engagement: LeakReviewEngagementSummary,
): string {
  const amount = (value: number) =>
    formatCurrency(value, engagement.currency, { decimals: 2 });
  const estimate = computeLeak({
    currency: engagement.currency,
    fee: engagement.fee,
    months: engagement.months,
    fte: engagement.fte,
    staffcost: engagement.staffcost,
    targetMarginPercent: engagement.targetMarginPercent,
    scopemove: engagement.scopemove,
    scopebilled: engagement.scopebilled,
    hourstracked: engagement.hourstracked,
  });
  const hoursTrackedLabel = {
    yes: "Tracked",
    partly: "Partly tracked",
    no: "Not tracked",
  }[engagement.hourstracked];

  return [
    `Fee for entered period: ${amount(engagement.fee)}`,
    `Period: ${engagement.months} months`,
    `Team size: ${engagement.fte} FTE`,
    `Staff cost for entered period: ${amount(engagement.staffcost)}`,
    `Target margin: ${engagement.targetMarginPercent}%`,
    `Delivery exposure contribution: ${amount(estimate.deliveryleak)}`,
    `Scope exposure contribution (midpoint): ${amount(estimate.scopeleak)}`,
    `Indicative exposure range: ${amount(engagement.exposureLow)} to ${amount(engagement.exposureHigh)}`,
    `Scope movement: ${SCOPE_MOVE_LABELS[engagement.scopemove]}`,
    `Scope billing status: ${SCOPE_BILLED_LABELS[engagement.scopebilled]}`,
    `Hours tracking: ${hoursTrackedLabel}`,
    "",
    "Estimate assumptions",
    leakEstimateMethodologyCopy.model,
    leakEstimateMethodologyCopy.scope,
    leakEstimateMethodologyCopy.combined,
    leakEstimateSensitivityCopy(engagement.hourstracked),
    leakEstimateMethodologyCopy.period,
    leakEstimateMethodologyCopy.limits,
  ].join("\n");
}

export function sanitizeLeakReviewPlainText(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f-\u009f]+/g, " ").trim();
}

export function wrapLeakReviewEmailHtml(content: string): string {
  return `<!doctype html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
      </head>
      <body style="margin: 0; padding: 0; background-color: #f3f4f6; color: #111827; font-family: Arial, Helvetica, sans-serif;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="width: 100%; border-collapse: collapse; background-color: #f3f4f6;">
          <tr>
            <td align="center" style="padding: 16px 8px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="width: 100%; max-width: 640px; table-layout: fixed; border-collapse: collapse; background-color: #ffffff;">
                <tr>
                  <td style="padding: 24px 20px; font-size: 15px; line-height: 1.6; overflow-wrap: anywhere; word-break: break-word; word-wrap: break-word;">
                    ${content}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>`;
}
