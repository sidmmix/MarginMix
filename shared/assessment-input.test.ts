import assert from "node:assert/strict";
import test from "node:test";
import {
  assessmentApiSchema,
  parseAssessmentCurrentMargin,
  sanitizeAssessmentDraft,
  stripAssessmentPii,
} from "./assessment-input";

const valid = {
  fullName: "Test Person",
  workEmail: "test@example.com",
  roleTitle: "Director",
  organisationName: "Example Company",
  organisationSize: "50-500",
  engagementType: "retainer",
  clientVolatility: "low",
  stakeholderComplexity: "low",
  seniorLeadershipInvolvement: "minimal",
  midLevelOversight: "low",
  executionThinkingMix: "balanced",
  iterationIntensity: "low",
  scopeChangeLikelihood: "low",
  crossFunctionalCoordination: "low",
};

test("assessment API accepts engine enums and rejects unsupported answers", () => {
  assert.equal(assessmentApiSchema.safeParse(valid).success, true);
  assert.equal(
    assessmentApiSchema.safeParse({ ...valid, seniorLeadershipInvolvement: "low" }).success,
    false,
  );
  assert.equal(assessmentApiSchema.safeParse({ ...valid, fullName: undefined }).success, false);
});

test("current margin must be greater than 0 and up to 100", () => {
  assert.equal(parseAssessmentCurrentMargin(undefined), undefined);
  assert.equal(parseAssessmentCurrentMargin(18), 18);
  assert.throws(() => parseAssessmentCurrentMargin(0));
  assert.throws(() => parseAssessmentCurrentMargin(101));
});

test("saved assessment progress drops contact details", () => {
  assert.deepEqual(
    stripAssessmentPii({
      fullName: "Test Person",
      workEmail: "test@example.com",
      roleTitle: "Director",
      organisationName: "Example Company",
      engagementType: "retainer",
    }),
    {
      fullName: "",
      workEmail: "",
      roleTitle: "",
      organisationName: "",
      engagementType: "retainer",
    },
  );
});

test("restored drafts drop contact details and unsupported answers", () => {
  assert.deepEqual(
    sanitizeAssessmentDraft({
      fullName: "Test Person",
      workEmail: "test@example.com",
      seniorLeadershipInvolvement: "low",
      engagementType: "retainer",
    }),
    {
      fullName: "",
      workEmail: "",
      seniorLeadershipInvolvement: "",
      engagementType: "retainer",
    },
  );
});
