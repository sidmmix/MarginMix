import assert from "node:assert/strict";
import test from "node:test";
import { getApiErrorMessage } from "./api-error";

test("reads messages from the shared API error envelope", () => {
  assert.equal(
    getApiErrorMessage({ error: { code: "VALIDATION_ERROR", message: "Check the form." } }),
    "Check the form.",
  );
  assert.equal(getApiErrorMessage({ error: { code: "INTERNAL_SERVER_ERROR" } }), undefined);
  assert.equal(getApiErrorMessage(null), undefined);
});

test("continues to read legacy API messages during rolling releases", () => {
  assert.equal(getApiErrorMessage({ message: "Older error message" }), "Older error message");
});
