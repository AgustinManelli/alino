import type { TokenUsage } from "./gateway/types";

export const AI_FEATURE_KEY = "ai_credits" as const;

export interface AIBillingConfig {
  tokensPerCredit: number;
  outputTokenWeightPct: number;
  minCreditCost: number;
}

export const DEFAULT_AI_BILLING_CONFIG: AIBillingConfig = {
  tokensPerCredit: 400,
  outputTokenWeightPct: 130,
  minCreditCost: 1,
};

export const AI_DEFAULT_CREDIT_COSTS = {
  enhance: 1,
  generateTasks: 3,
  splitTask: 3,
} as const;

export const AI_CREDIT_COSTS = AI_DEFAULT_CREDIT_COSTS;

export type AIOperation = keyof typeof AI_DEFAULT_CREDIT_COSTS;

export function calculateDynamicCredits(
  usage?: TokenUsage,
  fallbackCost: number = 1,
  config: AIBillingConfig = DEFAULT_AI_BILLING_CONFIG,
): number {
  const safeMin = Math.max(1, config.minCreditCost);
  if (!usage || !usage.totalTokens || usage.totalTokens <= 0) {
    return Math.max(safeMin, fallbackCost);
  }

  const tokensPerCredit = Math.max(1, config.tokensPerCredit);
  const outputMultiplier = Math.max(100, config.outputTokenWeightPct) / 100;
  const weightedTokens =
    Math.max(0, usage.promptTokens) +
    Math.max(0, usage.completionTokens) * outputMultiplier;
  const calculated = Math.ceil(weightedTokens / tokensPerCredit);
  return Math.max(safeMin, calculated);
}
