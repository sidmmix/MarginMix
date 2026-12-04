import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import express from "express";
import { sendApiError } from "../api-error";
import { apiNotFoundMiddleware } from "./api-not-found";

test("API validation, authentication, and server errors share one JSON format", async () => {
  const app = express();
  app.get("/api/test-validation", (_req, res) => {
    sendApiError(res, 400, "VALIDATION_ERROR", "Query text is required");
  });
  app.get("/api/test-authentication", (_req, res) => {
    sendApiError(res, 401, "AUTHENTICATION_REQUIRED", "Authentication required");
  });
  app.get("/api/test-server-error", (_req, res) => {
    sendApiError(res, 500, "INTERNAL_SERVER_ERROR", "Internal server error");
  });
  const server = createServer(app);

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const baseUrl = `http://127.0.0.1:${address.port}`;

    for (const [path, status, code, message] of [
      ["/api/test-validation", 400, "VALIDATION_ERROR", "Query text is required"],
      ["/api/test-authentication", 401, "AUTHENTICATION_REQUIRED", "Authentication required"],
      ["/api/test-server-error", 500, "INTERNAL_SERVER_ERROR", "Internal server error"],
    ] as const) {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, status);
      assert.match(response.headers.get("content-type") ?? "", /application\/json/);
      assert.deepEqual(await response.json(), { error: { code, message } });
    }
  } finally {
    if (server.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }
});

test("mistyped API paths return a useful JSON 404 without affecting other routes", async () => {
  const app = express();
  app.get("/api/benchmarks", (_req, res) => res.json({ results: [] }));
  app.use("/api", apiNotFoundMiddleware);
  app.use((_req, res) => res.status(200).type("html").send("Application page"));

  const server = createServer(app);
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const unknownApi = await fetch(`${baseUrl}/api/benchmarks/searhc?source=test`);
    assert.equal(unknownApi.status, 404);
    assert.match(unknownApi.headers.get("content-type") ?? "", /application\/json/);
    assert.deepEqual(await unknownApi.json(), {
      error: {
        code: "API_NOT_FOUND",
        message: "API endpoint not found. Check the URL and HTTP method, then try again.",
        details: {
          path: "/api/benchmarks/searhc",
          method: "GET",
        },
      },
    });

    const knownApi = await fetch(`${baseUrl}/api/benchmarks`);
    assert.equal(knownApi.status, 200);
    assert.deepEqual(await knownApi.json(), { results: [] });

    const applicationPage = await fetch(`${baseUrl}/application-route`);
    assert.equal(applicationPage.status, 200);
    assert.equal(await applicationPage.text(), "Application page");
  } finally {
    if (server.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }
});
