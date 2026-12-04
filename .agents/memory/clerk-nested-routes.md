---
name: Clerk nested-route browser expectations
description: Browser behavior for direct nested auth URLs with the development Clerk tenant.
---

When an unauthenticated browser opens a nested sign-in verification URL, Clerk can normalize the app URL to `/sign-in?redirect_url=<original nested URL>`. A nested sign-up continuation can instead redirect to Clerk's hosted `accounts.dev` sign-up form. The hosted form can render correctly even though the original query is no longer visible in the final browser URL.

**Why:** Server-side HTML checks cannot reveal Clerk's client-side routing and hosted account handoff, so tests that require one exact final URL may report valid behavior as broken.

**How to apply:** For direct-load and refresh tests, verify the correct Clerk form is visible and assert redirect intent where it remains available. Test a verification stage that depends on an active transaction only with a valid Clerk flow state.
