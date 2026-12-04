import assert from "node:assert/strict";
import { chromium, type Page } from "playwright";

const baseUrl =
  process.env.ACCOUNT_BROWSER_TEST_URL ??
  (process.env.REPLIT_DEV_DOMAIN
    ? `https://${process.env.REPLIT_DEV_DOMAIN}`
    : undefined);

assert.ok(
  baseUrl,
  "Set ACCOUNT_BROWSER_TEST_URL or REPLIT_DEV_DOMAIN to the running app URL.",
);

const cases = [
  {
    path: "/sign-in/verify-email-address?after_sign_in_url=%2Fdashboard",
    flow: "sign-in",
  },
  {
    path: "/sign-up/continue?redirect_url=%2Fdashboard",
    flow: "sign-up",
  },
  {
    path: "/dashboard?tab=activity#recent",
    flow: "sign-in",
    expectedReturnTo: "/dashboard?tab=activity#recent",
  },
] as const;

async function assertVisibleFlow(page: Page, flow: (typeof cases)[number]["flow"]) {
  const emailInput =
    flow === "sign-in"
      ? page.locator('input[name="identifier"]')
      : page.locator('input[name="emailAddress"]');

  await emailInput.waitFor({ state: "visible", timeout: 30_000 });
  await page.locator('input[type="password"]').waitFor({ state: "visible" });

  const pageText = await page.locator("body").innerText();
  assert.match(
    pageText,
    flow === "sign-in" ? /Welcome back/i : /Create your account/i,
    `Expected the Clerk ${flow} screen to be visible.`,
  );
}

const browser = await chromium.launch({
  headless: true,
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
    : {}),
});

try {
  for (const testCase of cases) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    const target = new URL(testCase.path, baseUrl);
    const response = await page.goto(target.toString(), {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    assert.equal(response?.status(), 200, `${testCase.path} should load successfully.`);
    await assertVisibleFlow(page, testCase.flow);

    if ("expectedReturnTo" in testCase) {
      const redirectUrl = new URL(page.url()).searchParams.get("redirect_url");
      assert.ok(redirectUrl, "Protected routes should retain their destination.");
      const redirectTarget = new URL(redirectUrl, baseUrl);
      const expectedTarget = new URL(testCase.expectedReturnTo, baseUrl);
      assert.equal(redirectTarget.pathname, expectedTarget.pathname);
      assert.equal(redirectTarget.search, expectedTarget.search);
      assert.equal(redirectTarget.hash, expectedTarget.hash);
    } else if (testCase.flow === "sign-in") {
      const redirectUrl = new URL(page.url()).searchParams.get("redirect_url");
      assert.ok(redirectUrl, "Clerk should retain the sign-in redirect context.");
      const redirectTarget = new URL(redirectUrl);
      assert.equal(redirectTarget.pathname, "/sign-in/verify-email-address");
      assert.equal(
        redirectTarget.searchParams.get("after_sign_in_url"),
        "/dashboard",
        "The nested sign-in URL should retain its query string.",
      );
    }

    await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
    await assertVisibleFlow(page, testCase.flow);
    assert.deepEqual(pageErrors, [], `${testCase.path} should not produce browser errors.`);

    console.log(
      `Verified ${testCase.flow} UI on direct load and refresh for ${testCase.path}.`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
