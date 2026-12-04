import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import express from "express";
import { XMLParser } from "fast-xml-parser";
import { assertValidSitemapXml } from "./sitemap-xml";
import { apiNotFoundMiddleware } from "../server/middlewares/api-not-found";
import { serveStatic } from "../server/static";
import { requestErrorHandler } from "../server/api-error";

const mode = process.argv[2] ?? "production";
assert.ok(
  mode === "production" || mode === "development",
  "Choose production (requires npm run build) or development.",
);

// Exercise the app's real HTTP serving handlers and HTML fallback without
// initializing unrelated database, authentication or external API clients.
const app = express();
const server = createServer(app);
let vite: Awaited<ReturnType<typeof import("../server/vite").setupVite>> | undefined;

try {
  app.use(express.json({ limit: "10mb" }));
  app.get("/api/test-known", (_req, res) => res.json({ result: "known endpoint" }));
  app.post("/api/test-json", (req, res) => res.json({ received: req.body }));
  app.use("/api", apiNotFoundMiddleware);
  app.use(requestErrorHandler);

  if (mode === "production") {
    serveStatic(app, path.resolve("dist/public"));
  } else {
    const { setupVite } = await import("../server/vite");
    vite = await setupVite(app, server);
  }
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;

  const knownApi = await fetch(`${origin}/api/test-known`);
  assert.equal(knownApi.status, 200, `${mode}: registered API routes must retain their response`);
  assert.match(knownApi.headers.get("content-type") ?? "", /application\/json/);
  assert.deepEqual(await knownApi.json(), { result: "known endpoint" });

  const validJson = await fetch(`${origin}/api/test-json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value: "valid" }),
  });
  assert.equal(validJson.status, 200, `${mode}: valid JSON API requests must retain their response`);
  assert.deepEqual(await validJson.json(), { received: { value: "valid" } });

  const malformedJson = await fetch(`${origin}/api/test-json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"value":',
  });
  assert.equal(malformedJson.status, 400, `${mode}: malformed JSON must remain a client error`);
  assert.match(malformedJson.headers.get("content-type") ?? "", /application\/json/);
  const malformedBody = await malformedJson.json();
  assert.deepEqual(malformedBody, {
    error: {
      code: "INVALID_REQUEST",
      message: "Request body must contain valid JSON.",
    },
  });
  assert.doesNotMatch(JSON.stringify(malformedBody), /Unexpected token|JSON input|position \d+/i);

  const unknownApi = await fetch(`${origin}/api/mistyped-endpoint?source=test`, {
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });
  assert.equal(unknownApi.status, 404, `${mode}: unknown API paths must return 404`);
  assert.match(unknownApi.headers.get("content-type") ?? "", /application\/json/);
  assert.deepEqual(await unknownApi.json(), {
    error: {
      code: "API_NOT_FOUND",
      message: "API endpoint not found. Check the URL and HTTP method, then try again.",
      details: {
        path: "/api/mistyped-endpoint",
        method: "GET",
      },
    },
  });

  const expected = readFileSync("client/public/sitemap.xml", "utf8");
  const parser = new XMLParser({ ignoreAttributes: false, ignorePiTags: true });
  for (const userAgent of ["Googlebot", "bingbot"]) {
    const response = await fetch(`${origin}/sitemap.xml`, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": userAgent, Accept: "*/*" },
    });
    assert.equal(response.status, 200, `${mode}: ${userAgent} must receive HTTP 200`);
    assert.equal(response.headers.has("location"), false, "Sitemap must not redirect");
    assert.match(
      response.headers.get("content-type") ?? "",
      /^(?:application|text)\/xml(?:\s*;|$)/i,
      `${mode}: sitemap must have an XML content type`,
    );
    const xml = await response.text();
    assertValidSitemapXml(xml);
    const { urlset } = parser.parse(xml);
    assert.equal(urlset["@_xmlns"], "http://www.sitemaps.org/schemas/sitemap/0.9");
    const entries = Array.isArray(urlset.url) ? urlset.url : [urlset.url];
    assert.ok(entries.length > 0 && entries.every((entry: { loc?: string } | undefined) =>
      typeof entry?.loc === "string" && URL.canParse(entry.loc)),
    "Sitemap must contain absolute URL entries");
    assert.equal(xml, expected, `${mode}: server must deliver the published sitemap, not HTML`);
  }

  const sitemapDocument = parser.parse(expected) as {
    urlset: { url: { loc: string }[] | { loc: string } };
  };
  const sitemapEntries = Array.isArray(sitemapDocument.urlset.url)
    ? sitemapDocument.urlset.url
    : [sitemapDocument.urlset.url];
  for (const { loc } of sitemapEntries) {
    const pageUrl = new URL(loc);
    const response = await fetch(`${origin}${pageUrl.pathname}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    assert.equal(response.status, 200, `${mode}: public page ${pageUrl.pathname} must return 200`);
    const html = await response.text();
    assert.ok(
      html.includes(`<link rel="canonical" href="${loc}" />`),
      `${mode}: public page ${pageUrl.pathname} must include its canonical URL`,
    );
  }

  const accountFlowPaths = [
    "/sign-in/verify-email-address",
    "/sign-in/factor-one/verify",
    "/sign-up/continue",
    "/sign-up/verify-email-address?next=%2Fdashboard",
  ];
  for (const accountPath of accountFlowPaths) {
    const response = await fetch(`${origin}${accountPath}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    assert.equal(response.status, 200, `${mode}: account flow ${accountPath} must return 200`);
    assert.equal(response.headers.has("location"), false, `${mode}: account flow must not redirect`);
    const html = await response.text();
    assert.match(
      html,
      /<meta name="robots" content="noindex, nofollow" \/>/,
      `${mode}: account flow ${accountPath} must remain noindex`,
    );
    assert.doesNotMatch(
      html,
      /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i,
      `${mode}: account flow ${accountPath} must not gain a canonical URL`,
    );
  }

  for (const unknownPath of [
    "/sign-inventory",
    "/sign-inventory/verify",
    "/sign-updates",
    "/sign-updates/continue",
  ]) {
    const response = await fetch(`${origin}${unknownPath}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    assert.equal(response.status, 404, `${mode}: unknown route ${unknownPath} must return 404`);
    const html = await response.text();
    assert.match(html, /<meta name="robots" content="noindex, nofollow" \/>/);
    assert.doesNotMatch(html, /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/i);
  }

  const missingPage = await fetch(`${origin}/missing-page`, {
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });
  assert.equal(missingPage.status, 404, `${mode}: unknown routes must return 404`);
  const missingHtml = await missingPage.text();
  assert.match(missingHtml, /name="robots" content="noindex, nofollow"/);
  assert.doesNotMatch(missingHtml, /rel="canonical"/);

  console.log(
    `Verified ${mode} API responses, sitemap delivery, public page canonicals, nested account flows and unknown-route 404s.`,
  );
} finally {
  await vite?.environments.client.depsOptimizer?.scanProcessing;
  await vite?.close();
  if (server.listening) {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}
