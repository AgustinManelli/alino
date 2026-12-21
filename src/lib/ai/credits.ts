import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TokenUsage } from "./gateway/types";
import {
  AI_FEATURE_KEY,
  DEFAULT_AI_BILLING_CONFIG,
  calculateDynamicCredits,
  type AIBillingConfig,
} from "./creditCosts";

export interface CreditPreCheckResult {
  allowed: boolean;
  totalAvailable: number;
  remaining: number;
  extraRemaining: number;
  limit: number;
  isUnlimited: boolean;
  errorResponse?: NextResponse;
}

export interface CreditDeductionResult {
  allowed: boolean;
  creditCost: number;
  remainingCredits: number;
  reason?: string;
  errorResponse?: NextResponse;
}

const BILLING_CONFIG_TTL_MS = 60_000;
let cachedBillingConfig: { value: AIBillingConfig; expiresAt: number } | null = null;

export async function getAIBillingConfig(
  supabase: SupabaseClient,
): Promise<AIBillingConfig> {
  const now = Date.now();
  if (cachedBillingConfig && cachedBillingConfig.expiresAt > now) {
    return cachedBillingConfig.value;
  }

  try {
    const { data, error } = await supabase.rpc("get_ai_billing_config");
    if (error || !data || typeof data !== "object") {
      return DEFAULT_AI_BILLING_CONFIG;
    }

    const raw = data as {
      tokens_per_credit?: unknown;
      output_token_weight_pct?: unknown;
      min_credit_cost?: unknown;
    };

    const value: AIBillingConfig = {
      tokensPerCredit:
        typeof raw.tokens_per_credit === "number" && raw.tokens_per_credit > 0
          ? raw.tokens_per_credit
          : DEFAULT_AI_BILLING_CONFIG.tokensPerCredit,
      outputTokenWeightPct:
        typeof raw.output_token_weight_pct === "number" &&
        raw.output_token_weight_pct >= 100
          ? raw.output_token_weight_pct
          : DEFAULT_AI_BILLING_CONFIG.outputTokenWeightPct,
      minCreditCost:
        typeof raw.min_credit_cost === "number" && raw.min_credit_cost >= 1
          ? raw.min_credit_cost
          : DEFAULT_AI_BILLING_CONFIG.minCreditCost,
    };

    cachedBillingConfig = { value, expiresAt: now + BILLING_CONFIG_TTL_MS };
    return value;
  } catch {
    return DEFAULT_AI_BILLING_CONFIG;
  }
}

export async function preCheckAICredits(
  supabase: SupabaseClient,
  _userId: string,
): Promise<CreditPreCheckResult> {
  try {
    const { data: usageData, error: usageError } = await supabase.rpc(
      "get_feature_usage",
      { p_feature_key: AI_FEATURE_KEY },
    );

    if (usageError || !usageData) {
      console.error("[CreditManager] Failed to verify credits:", usageError);
      return {
        allowed: false,
        totalAvailable: 0,
        remaining: 0,
        extraRemaining: 0,
        limit: 0,
        isUnlimited: false,
        errorResponse: NextResponse.json(
          { code: "AI_SERVICE_UNAVAILABLE", error: "AI_SERVICE_UNAVAILABLE" },
          { status: 503 },
        ),
      };
    }

    const isUnlimited = (usageData.limit ?? 0) >= 9999999;
    const totalAvailable =
      (usageData.remaining ?? 0) + (usageData.extra_remaining ?? 0);

    if (!isUnlimited && totalAvailable <= 0) {
      return {
        allowed: false,
        totalAvailable: 0,
        remaining: usageData.remaining ?? 0,
        extraRemaining: usageData.extra_remaining ?? 0,
        limit: usageData.limit ?? 0,
        isUnlimited: false,
        errorResponse: NextResponse.json(
          {
            code: "AI_LIMIT_EXCEEDED",
            error: "AI_LIMIT_EXCEEDED",
            remaining: 0,
            limit: usageData.limit ?? 0,
          },
          { status: 429 },
        ),
      };
    }

    return {
      allowed: true,
      totalAvailable,
      remaining: usageData.remaining ?? 0,
      extraRemaining: usageData.extra_remaining ?? 0,
      limit: usageData.limit ?? 0,
      isUnlimited,
    };
  } catch (err: unknown) {
    console.error("[CreditManager] Unexpected preCheckAICredits error:", err);
    return {
      allowed: false,
      totalAvailable: 0,
      remaining: 0,
      extraRemaining: 0,
      limit: 0,
      isUnlimited: false,
      errorResponse: NextResponse.json(
        { code: "AI_SERVICE_UNAVAILABLE", error: "AI_SERVICE_UNAVAILABLE" },
        { status: 503 },
      ),
    };
  }
}

export async function deductAICredits(
  supabase: SupabaseClient,
  usage?: TokenUsage,
  fallbackCost: number = 1,
): Promise<CreditDeductionResult> {
  const billingConfig = await getAIBillingConfig(supabase);
  const creditCost = calculateDynamicCredits(usage, fallbackCost, billingConfig);

  try {
    const { data: creditRes, error: creditError } = await supabase.rpc(
      "consume_feature_limit",
      {
        p_feature_key: AI_FEATURE_KEY,
        p_cost: creditCost,
      },
    );

    if (creditError || creditRes?.allowed === false) {
      const reason = creditRes?.reason || "monthly_limit_exceeded";
      const isFeatureNotAvailable = reason === "feature_not_available";
      const status = isFeatureNotAvailable ? 403 : 429;
      const code = isFeatureNotAvailable
        ? "FEATURE_NOT_AVAILABLE"
        : "AI_LIMIT_EXCEEDED";

      return {
        allowed: false,
        creditCost,
        remainingCredits: 0,
        reason,
        errorResponse: NextResponse.json(
          {
            code,
            error: code,
            used: creditRes?.used ?? 0,
            limit: creditRes?.limit ?? 0,
            remaining: 0,
          },
          { status },
        ),
      };
    }

    const totalRemaining =
      (creditRes?.remaining ?? 0) + (creditRes?.extra_remaining ?? 0);

    return {
      allowed: true,
      creditCost,
      remainingCredits: totalRemaining,
    };
  } catch (err: unknown) {
    console.error("[CreditManager] Critical consume_feature_limit error:", err);
    return {
      allowed: false,
      creditCost,
      remainingCredits: 0,
      reason: "internal_error",
      errorResponse: NextResponse.json(
        {
          code: "CREDIT_DEDUCTION_FAILED",
          error: "CREDIT_DEDUCTION_FAILED",
        },
        { status: 500 },
      ),
    };
  }
}
