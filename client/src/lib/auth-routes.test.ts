import assert from "node:assert/strict";
import test from "node:test";
import {
  getSafeReturnTo,
  getSignInRoute,
  getSignInUrl,
  getSignUpUrl,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "./auth-routes";

test("account entry points share the app sign-in and sign-up paths", () => {
  assert.equal(SIGN_IN_PATH, "/sign-in");
  assert.equal(SIGN_UP_PATH, "/sign-up");
  assert.equal(getSignInUrl(), "/sign-in");
  assert.equal(getSignUpUrl(), "/sign-up");
  assert.equal(getSignInRoute(), "/sign-in");
});

test("safe return destinations preserve the requested page and its query", () => {
  const returnTo = getSafeReturnTo(
    "https://example.test/dashboard?tab=activity#recent",
    "https://example.test",
  );

  assert.equal(returnTo, "/dashboard?tab=activity#recent");
  assert.equal(
    getSignInUrl(returnTo),
    "/sign-in?redirect_url=%2Fdashboard%3Ftab%3Dactivity%23recent",
  );
  assert.equal(
    getSignInRoute(returnTo),
    "/sign-in?redirect_url=%2Fdashboard%3Ftab%3Dactivity%23recent",
  );
  assert.equal(
    getSignUpUrl(returnTo),
    "/sign-up?redirect_url=%2Fdashboard%3Ftab%3Dactivity%23recent",
  );
});

test("safe return destinations respect a configured app base path", () => {
  assert.equal(
    getSafeReturnTo(
      "https://example.test/app/dashboard?view=summary",
      "https://example.test",
      "/app",
    ),
    "/app/dashboard?view=summary",
  );
  assert.equal(
    getSafeReturnTo(
      "https://example.test/dashboard",
      "https://example.test",
      "/app",
    ),
    null,
  );
});

test("external and account-flow destinations are not used as return targets", () => {
  assert.equal(getSafeReturnTo(null, "https://example.test"), null);
  assert.equal(
    getSafeReturnTo("https://other.test/dashboard", "https://example.test"),
    null,
  );
  assert.equal(
    getSafeReturnTo("https://example.test/sign-in/continue", "https://example.test"),
    null,
  );
  assert.equal(
    getSafeReturnTo("https://example.test/sign-up", "https://example.test"),
    null,
  );
});
