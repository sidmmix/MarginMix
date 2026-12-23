/**
 * Browser regression for invalid and corrected engagement calculator entries.
 * Uses synthetic values and a local Vite server; it never submits data externally.
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { chromium, type Page } from "playwright";
import { createServer as createViteServer } from "vite";
import viteConfig from "../vite.config";
import { computeLeak, LEAK_RESULT_STORAGE_KEY } from "../shared/leak-engine";
import { LEAK_ESTIMATES_STORAGE_KEY } from "../client/src/lib/leak-estimates";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const invalidFields = [
  ["#fee", "Enter a fee greater than zero."],
  ["#months", "Enter whole months between 1 and 60."],
  ["#fte", "Enter FTE between 0.1 and 200."],
  ["#staffcost", "Enter staff cost greater than zero."],
  ["#scope_move", "Select a valid scope movement."],
  ["#scope_billed", "Select a valid scope billing status."],
  ["#hours_tracked", "Select a valid hours-tracking option."],
] as const;
const storedKeys = {
  estimates: LEAK_ESTIMATES_STORAGE_KEY,
  result: LEAK_RESULT_STORAGE_KEY,
};
const existingResult = computeLeak({
  currency: "USD",
  fee: 80_000,
  months: 4,
  fte: 1.5,
  staffcost: 35_000,
  targetMarginPercent: 40,
  scopemove: "slight",
  scopebilled: "billed",
  hourstracked: "yes",
});
const existingEstimates = [{ label: "Existing synthetic estimate", result: existingResult }];

async function focusIs(page: Page, selector: string): Promise<boolean> {
  return page.locator(selector).evaluate((element) => element === document.activeElement);
}

async function chooseOption(page: Page, control: string, option: string) {
  await page.locator(control).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

async function verifyCalculator(browser: Awaited<ReturnType<typeof chromium.launch>>, origin: string, width: number, height: number) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "no-preference",
  });
  const testPage = await context.newPage();
  const pageErrors: string[] = [];
  testPage.on("pageerror", (error) => pageErrors.push(error.message));

  try {
    await testPage.addInitScript(({ keys, estimates, result }) => {
      localStorage.setItem("marginmix_cookie_consent", "declined");
      sessionStorage.setItem(keys.estimates, JSON.stringify(estimates));
      sessionStorage.setItem(keys.result, JSON.stringify(result));
    }, { keys: storedKeys, estimates: existingEstimates, result: existingResult });

    const response = await testPage.goto(origin);
    assert.equal(response?.status(), 200, "Calculator route should load");
    await testPage.getByRole("heading", { name: "Engagement leak calculator", exact: true }).waitFor();

    await testPage.locator("#fee").fill("0");
    await testPage.locator("#months").fill("61");
    await testPage.locator("#fte").fill("0");
    await testPage.locator("#staffcost").fill("0");
    await testPage.getByRole("button", { name: "Calculate and compare estimates", exact: true }).click();

    await testPage.getByRole("alert").getByText(
      "Complete or correct all fields highlighted in red before calculating.",
      { exact: true },
    ).waitFor();
    for (const [selector, message] of invalidFields) {
      await testPage.locator(selector).waitFor();
      assert.equal(await testPage.locator(selector).getAttribute("aria-invalid"), "true", `${selector} is marked invalid`);
      await testPage.getByText(message, { exact: true }).waitFor();
    }
    await testPage.waitForFunction(() => document.activeElement === document.querySelector("#fee"));
    assert.equal(await focusIs(testPage, "#fee"), true, "First invalid field receives focus");
    assert.equal(new URL(testPage.url()).pathname, "/free-tier/calculator", "Invalid input stays on the form");

    const unchangedStorage = await testPage.evaluate((keys) => ({
      estimates: sessionStorage.getItem(keys.estimates),
      result: sessionStorage.getItem(keys.result),
    }), storedKeys);
    assert.deepEqual(unchangedStorage, {
      estimates: JSON.stringify(existingEstimates),
      result: JSON.stringify(existingResult),
    }, "Invalid input must not add or replace saved estimates");

    await testPage.locator("#fee").fill("100000");
    await testPage.locator("#months").fill("6");
    await testPage.locator("#fte").fill("2");
    await testPage.locator("#staffcost").fill("50000");
    await chooseOption(testPage, "#scope_move", "Moderate");
    await chooseOption(testPage, "#scope_billed", "Partly billed");
    await chooseOption(testPage, "#hours_tracked", "Partly");

    for (const [selector] of invalidFields) {
      assert.notEqual(await testPage.locator(selector).getAttribute("aria-invalid"), "true", `${selector} error clears after correction`);
    }

    // Clearing an edited value must still block the first submission without losing saved data.
    await testPage.locator("#fee").fill("");
    await testPage.getByRole("button", { name: "Calculate and compare estimates", exact: true }).click();
    await testPage.getByText("Enter a fee greater than zero.", { exact: true }).waitFor();
    await testPage.waitForFunction(() => document.activeElement === document.querySelector("#fee"));
    assert.deepEqual(await testPage.evaluate((keys) => ({
      estimates: sessionStorage.getItem(keys.estimates),
      result: sessionStorage.getItem(keys.result),
    }), storedKeys), {
      estimates: JSON.stringify(existingEstimates),
      result: JSON.stringify(existingResult),
    }, "Clearing a previously valid field must not change saved estimates");
    await testPage.locator("#fee").fill("100000");

    await testPage.getByRole("button", { name: "Calculate and compare estimates", exact: true }).click();
    await testPage.waitForURL("**/free-tier/calculator/output");
    await testPage.getByRole("heading", { name: "Engagement leak analysis", exact: true }).waitFor();
    await testPage.getByText(/^Fee USD\s+100,000 over 6 months\. 2 FTE\.$/).waitFor();

    const saved = await testPage.evaluate((keys) => ({
      estimates: JSON.parse(sessionStorage.getItem(keys.estimates) ?? "[]"),
      result: JSON.parse(sessionStorage.getItem(keys.result) ?? "null"),
    }), storedKeys);
    assert.equal(saved.estimates.length, 2, "Corrected submission adds exactly one estimate");
    assert.equal(saved.estimates[0].label, "Existing synthetic estimate", "Existing estimate remains intact");
    assert.equal(saved.estimates[1].label, "Engagement 2", "Corrected estimate is saved");
    assert.equal(saved.estimates[1].result.input.fee, 100_000);
    assert.equal(saved.result.input.fee, 100_000);
    assert.deepEqual(pageErrors, [], `Browser runtime errors:\n${pageErrors.join("\n")}`);
    console.log(`PASS calculator validation at ${width}x${height}`);
  } finally {
    await context.close();
  }
}

const OFFLINE_CLERK_REACT_ID = "\0offline-clerk-react";
const OFFLINE_CLERK_INTERNAL_ID = "\0offline-clerk-internal";

const offlineClerkPlugin = {
  name: "offline-clerk-stub",
  enforce: "pre" as const,
  resolveId(source: string) {
    if (source === "@clerk/react") return OFFLINE_CLERK_REACT_ID;
    if (source === "@clerk/react/internal") return OFFLINE_CLERK_INTERNAL_ID;
    return null;
  },
  load(id: string) {
    if (id === OFFLINE_CLERK_REACT_ID) {
      return `
        export function ClerkProvider({ children }) { return children; }
        export function Show({ when, children }) { return when === "signed-out" ? children : null; }
        export function SignIn() { return null; }
        export function SignUp() { return null; }
        export function useAuth() { return { isLoaded: true, isSignedIn: false }; }
        export function useUser() { return { isLoaded: true, isSignedIn: false, user: null }; }
        export function useClerk() { return { signOut: async () => {} }; }
      `;
    }
    if (id === OFFLINE_CLERK_INTERNAL_ID) {
      return `export function publishableKeyFromHost() { return "pk_test_offline_calculator_test"; }`;
    }
    return null;
  },
};

const app = express();
const server = http.createServer(app);
const vite = await createViteServer({
  ...viteConfig,
  plugins: [offlineClerkPlugin, ...(viteConfig.plugins ?? [])],
  configFile: false,
  server: {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true,
  },
  appType: "custom",
});
app.use(vite.middlewares);
app.use("*", async (request, response, next) => {
  try {
    const template = await fs.readFile(path.join(projectRoot, "client", "index.html"), "utf8");
    const html = await vite.transformIndexHtml(request.originalUrl, template);
    response.status(200).set({ "Content-Type": "text/html" }).end(html);
  } catch (error) {
    vite.ssrFixStacktrace(error as Error);
    next(error);
  }
});

let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
let listening = false;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || "/repl/tools/bin/chromium",
    args: ["--no-sandbox"],
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      listening = true;
      resolve();
    });
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}/free-tier/calculator`;

  for (const viewport of [{ width: 1365, height: 900 }, { width: 390, height: 844 }]) {
    await verifyCalculator(browser, origin, viewport.width, viewport.height);
  }
} finally {
  await browser?.close();
  await vite.close();
  if (listening) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}
