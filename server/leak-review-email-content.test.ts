import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildLeakReviewEngagementRows, wrapLeakReviewEmailHtml } from "./leak-review-email-content";
import { leakEstimateMethodologyCopy } from "../shared/leak-engine/methodology-copy";
import { computeLeak, formatCurrency } from "../shared/leak-engine";

test("review email summary includes calculator inputs and their assumptions", () => {
  const html = buildLeakReviewEngagementRows({
    currency: "USD",
    fee: 100_000,
    months: 3,
    fte: 3,
    staffcost: 60_000,
    targetMarginPercent: 40,
    exposureLow: 8_000,
    exposureHigh: 12_000,
    scopemove: "moderate",
    scopebilled: "unbilled",
    hourstracked: "no",
  });

  for (const expected of [
    "Moderate creep",
    "Unbilled",
    "Not tracked",
    "30% of the period fee",
    "preset ranges as a share of the period fee",
    "larger of the delivery and scope estimates plus half the smaller",
    "±30%",
    "not a statistical confidence interval",
    "Fee and staff cost cover the same entered period",
    "not audited loss or recovered revenue",
    "excludes other non-labour direct costs",
    "not been calibrated against actual engagement outcomes",
  ]) {
    assert.ok(html.includes(expected), `email summary must include ${expected}`);
  }
});

test("review email shows delivery and scope contributions from the calculator method", () => {
  const engagement = {
    currency: "USD" as const,
    fee: 100_000,
    months: 3,
    fte: 3,
    staffcost: 80_000,
    targetMarginPercent: 40,
    scopemove: "moderate" as const,
    scopebilled: "unbilled" as const,
    hourstracked: "no" as const,
  };
  const estimate = computeLeak(engagement);
  const html = buildLeakReviewEngagementRows({
    ...engagement,
    exposureLow: estimate.leaklow,
    exposureHigh: estimate.leakhigh,
  });

  assert.equal(estimate.deliveryleak, 20_000);
  assert.equal(Math.round(estimate.scopeleak), 7_000);
  assert.ok(html.includes(
    `<strong>Delivery exposure contribution:</strong> ${formatCurrency(estimate.deliveryleak, "USD", { decimals: 2 })}`,
  ));
  assert.ok(html.includes(
    `<strong>Scope exposure contribution (midpoint):</strong> ${formatCurrency(estimate.scopeleak, "USD", { decimals: 2 })}`,
  ));
  assert.ok(html.includes(
    `<strong>Indicative exposure range:</strong> ${formatCurrency(estimate.leaklow, "USD", { decimals: 2 })} to ${formatCurrency(estimate.leakhigh, "USD", { decimals: 2 })}`,
  ));
  assert.ok(html.includes("not audited loss or recovered revenue"));
});

test("internal and confirmation emails both include the shared assumptions", () => {
  const resendSource = readFileSync("server/resend.ts", "utf8");
  const emailRowsBuilderCalls = resendSource.match(/buildLeakReviewEngagementRows\(contact\.engagement\)/g) ?? [];
  assert.equal(emailRowsBuilderCalls.length, 1);

  const methodology = [
    leakEstimateMethodologyCopy.model,
    leakEstimateMethodologyCopy.scope,
    leakEstimateMethodologyCopy.combined,
    leakEstimateMethodologyCopy.period,
    leakEstimateMethodologyCopy.limits,
  ];
  const rows = buildLeakReviewEngagementRows({
    currency: "USD",
    fee: 100_000,
    months: 3,
    fte: 3,
    staffcost: 60_000,
    targetMarginPercent: 40,
    exposureLow: 8_000,
    exposureHigh: 12_000,
    scopemove: "moderate",
    scopebilled: "unbilled",
    hourstracked: "no",
  });

  for (const line of methodology) {
    assert.ok(rows.includes(line), `shared email rows must include ${line}`);
  }

  assert.equal((resendSource.match(/\$\{engagementRows\}/g) ?? []).length, 2);
  assert.equal((resendSource.match(/wrapLeakReviewEmailHtml\(`/g) ?? []).length, 2);
});

test("review email layout fits narrow screens and wraps long content", () => {
  const rows = buildLeakReviewEngagementRows({
    currency: "USD",
    fee: 999_999_999_999,
    months: 3,
    fte: 3,
    staffcost: 60_000,
    targetMarginPercent: 40,
    exposureLow: 8_000,
    exposureHigh: 12_000,
    scopemove: "moderate",
    scopebilled: "unbilled",
    hourstracked: "no",
  });
  const html = wrapLeakReviewEmailHtml(`<h1>Review</h1>${rows}`);

  assert.match(html, /name="viewport" content="width=device-width, initial-scale=1\.0"/);
  assert.match(html, /width="100%" style="width: 100%; max-width: 640px; table-layout: fixed;/);
  assert.match(html, /overflow-wrap: anywhere; word-break: break-word; word-wrap: break-word;/);
  assert.match(html, /<p style="[^"]*overflow-wrap: anywhere[^"]*">/);
  assert.ok(html.includes("Estimate assumptions"));
  assert.ok(html.includes(formatCurrency(999_999_999_999, "USD", { decimals: 2 })));
});

test("review email summary escapes user-controlled engagement labels", () => {
  const html = buildLeakReviewEngagementRows({
    currency: "USD",
    fee: 1,
    months: 1,
    fte: 1,
    staffcost: 0,
    targetMarginPercent: 40,
    exposureLow: 0,
    exposureHigh: 0,
    scopemove: "none",
    scopebilled: "billed",
    hourstracked: "yes",
  });

  assert.ok(html.includes("Fee for entered period:"));
  assert.doesNotMatch(html, /<script>/i);
});
