import { z } from "zod/v4";

export const ASSESSMENT_PII_FIELDS = [
  "fullName",
  "workEmail",
  "roleTitle",
  "organisationName",
] as const;

export const organisationSizeOptions = ["50-500", "500-1000", "1000-1500", "1500-2000"] as const;
export const industryOptions = [
  "marketing-advertising",
  "ites",
  "management-consulting",
  "computer-software",
] as const;
export const decisionEvaluatingOptions = [
  "new-client",
  "new-client-win",
  "renewal",
  "renewal-extension",
  "scope-expansion",
  "escalation",
  "strategic-exception",
  "exploratory",
] as const;
export const specifyContextOptions = ["single-client", "group-of-clients"] as const;
export const engagementClassificationOptions = [
  "new",
  "ongoing-less-6",
  "ongoing-6-12",
  "ongoing-12-plus",
  "renewal-expansion",
] as const;
export const engagementTypeOptions = [
  "commission",
  "fixed-fee",
  "retainer",
  "outcome-based",
  "hybrid",
  "hybrid-retainer-commission",
  "hybrid-retainer-outcome",
  "ites-tm",
  "ites-fixed-price",
  "ites-managed-services",
  "ites-retainer",
  "ites-outcome",
  "ites-hybrid",
  "mc-fixed-fee",
  "mc-retainer",
  "mc-tm",
  "mc-outcome",
  "mc-hybrid",
  "sw-implementation",
  "sw-managed-services",
  "sw-saas-services",
  "sw-fixed-price",
  "sw-tm",
  "sw-outcome",
] as const;
export const deliveryModelOptions = [
  "onshore-only",
  "offshore-only",
  "hybrid-onshore-offshore",
  "nearshore",
] as const;
export const levelOptions = ["low", "medium", "high"] as const;
export const seniorLeadershipOptions = ["minimal", "periodic", "frequent", "continuous"] as const;
export const executionThinkingOptions = [
  "execution-heavy",
  "balanced",
  "thinking-heavy",
  "advisory-solutioning",
  "strategy-advisory",
  "technical-implementation",
] as const;
export const aiEffortShiftOptions = [
  "junior_execution",
  "mid_level_production",
  "senior_thinking_review",
  "no_clear_substitution",
] as const;
export const marginalValueOptions = ["significant", "some", "minimal", "none"] as const;
export const seniorOversightOptions = [
  "less",
  "less_than_usual",
  "about_same",
  "more",
  "more_than_usual",
] as const;
export const coordinationDragOptions = ["minimal", "moderate", "heavy"] as const;
export const deliveryConfidenceOptions = ["high", "some_concerns", "low"] as const;
export const aiHoursOptions = ["0-25", "25-50", "50-75", "75-100", "na"] as const;
export const yesNoNaOptions = ["yes", "no", "na"] as const;

const optionalDeliveryModel = z.union([
  z.enum(deliveryModelOptions),
  z.literal(""),
]).optional();

export const assessmentApiSchema = z.object({
  fullName: z.string().trim().min(1).max(255),
  workEmail: z.string().trim().email().max(255),
  roleTitle: z.string().trim().min(1).max(255),
  organisationName: z.string().trim().min(1).max(255),
  organisationSize: z.string().trim().min(1).max(50),
  industry: z.enum(industryOptions).default("marketing-advertising"),
  decisionEvaluating: z.enum(decisionEvaluatingOptions).default("exploratory"),
  engagementType: z.enum(engagementTypeOptions),
  deliveryModel: optionalDeliveryModel,
  specifyContext: z.enum(specifyContextOptions).default("single-client"),
  engagementClassification: z.enum(engagementClassificationOptions).default("new"),
  clientVolatility: z.enum(levelOptions),
  stakeholderComplexity: z.enum(levelOptions),
  seniorLeadershipInvolvement: z.enum(seniorLeadershipOptions),
  midLevelOversight: z.enum(levelOptions),
  executionThinkingMix: z.enum(executionThinkingOptions),
  iterationIntensity: z.enum(levelOptions),
  scopeChangeLikelihood: z.enum(levelOptions),
  crossFunctionalCoordination: z.enum(levelOptions),
  aiEffortShift: z.enum(aiEffortShiftOptions).default("no_clear_substitution"),
  marginalValueSaturation: z.enum(marginalValueOptions).default("significant"),
  seniorOversightLoad: z.enum(seniorOversightOptions).default("about_same"),
  coordinationDecisionDrag: z.enum(coordinationDragOptions).default("moderate"),
  deliveryConfidence: z.enum(deliveryConfidenceOptions).default("high"),
  aiHumanHoursReplaced: z.enum(aiHoursOptions).default("na"),
  aiCommercialImpactMeasured: z.enum(yesNoNaOptions).default("na"),
  aiAgenticFramework: z.enum(yesNoNaOptions).default("na"),
  openSignal: z.string().max(4000).optional(),
  currentMargin: z.number().finite().gt(0).max(100).optional(),
});

export type AssessmentApiInput = z.infer<typeof assessmentApiSchema>;

export function parseAssessmentCurrentMargin(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 100) {
    throw new Error("Current margin must be greater than 0 and up to 100.");
  }
  return parsed;
}

const restoredEnumFields: Record<string, readonly string[]> = {
  organisationSize: organisationSizeOptions,
  industry: industryOptions,
  decisionEvaluating: decisionEvaluatingOptions,
  engagementType: engagementTypeOptions,
  deliveryModel: deliveryModelOptions,
  specifyContext: specifyContextOptions,
  engagementClassification: engagementClassificationOptions,
  clientVolatility: levelOptions,
  stakeholderComplexity: levelOptions,
  seniorLeadershipInvolvement: seniorLeadershipOptions,
  midLevelOversight: levelOptions,
  executionThinkingMix: executionThinkingOptions,
  iterationIntensity: levelOptions,
  scopeChangeLikelihood: levelOptions,
  crossFunctionalCoordination: levelOptions,
  aiEffortShift: aiEffortShiftOptions,
  marginalValueSaturation: marginalValueOptions,
  seniorOversightLoad: seniorOversightOptions,
  coordinationDecisionDrag: coordinationDragOptions,
  deliveryConfidence: deliveryConfidenceOptions,
  aiHumanHoursReplaced: aiHoursOptions,
  aiCommercialImpactMeasured: yesNoNaOptions,
  aiAgenticFramework: yesNoNaOptions,
};

export function stripAssessmentPii<T extends Record<string, unknown>>(data: T): T {
  const next: Record<string, unknown> = { ...data };
  for (const field of ASSESSMENT_PII_FIELDS) {
    if (field in next) next[field] = "";
  }
  return next as T;
}

export function sanitizeAssessmentDraft<T extends Record<string, unknown>>(data: T): T {
  const next: Record<string, unknown> = { ...stripAssessmentPii(data) };
  for (const [field, allowed] of Object.entries(restoredEnumFields)) {
    const value = next[field];
    if (typeof value === "string" && value !== "" && !allowed.includes(value)) {
      next[field] = "";
    }
  }
  return next as T;
}
