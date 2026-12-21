import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { AIFeatureKey, SubscriptionTier } from "./permissions";
import { preCheckAICredits, deductAICredits } from "./credits";

export { preCheckAICredits, deductAICredits };

interface AuthSuccess {
  user: User;
  supabase: SupabaseClient;
  errorResponse?: never;
}

interface AuthFailure {
  user?: never;
  supabase?: never;
  errorResponse: NextResponse;
}

export async function getAuthenticatedUser(): Promise<AuthSuccess | AuthFailure> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      errorResponse: NextResponse.json(
        { code: "UNAUTHORIZED", error: "UNAUTHORIZED" },
        { status: 401 },
      ),
    };
  }

  return { user, supabase };
}

export interface FeatureAccessSuccess {
  allowed: true;
  tier: SubscriptionTier;
  errorResponse?: never;
}

export interface FeatureAccessFailure {
  allowed: false;
  tier: SubscriptionTier;
  errorResponse: NextResponse;
}

export type FeatureAccessResult = FeatureAccessSuccess | FeatureAccessFailure;

export async function checkAIFeatureAccess(
  supabase: SupabaseClient,
  _userId: string,
  feature: AIFeatureKey,
): Promise<FeatureAccessResult> {
  const { data, error } = await supabase.rpc("check_user_ai_feature_access", {
    p_feature_key: feature,
  });

  if (error || !data || typeof data !== "object") {
    console.error("[checkAIFeatureAccess] RPC error:", error);
    return {
      allowed: false,
      tier: "free",
      errorResponse: NextResponse.json(
        { code: "AI_SERVICE_UNAVAILABLE", error: "AI_SERVICE_UNAVAILABLE" },
        { status: 503 },
      ),
    };
  }

  const payload = data as {
    allowed?: boolean;
    tier?: string;
    required_tiers?: string[];
  };

  const currentTier = (payload.tier || "free") as SubscriptionTier;
  if (payload.allowed !== true) {
    return {
      allowed: false,
      tier: currentTier,
      errorResponse: NextResponse.json(
        {
          code: "TIER_INSUFFICIENT",
          error: "TIER_INSUFFICIENT",
          feature,
          currentTier,
          requiredTiers: Array.isArray(payload.required_tiers)
            ? payload.required_tiers
            : [],
        },
        { status: 403 },
      ),
    };
  }

  return {
    allowed: true,
    tier: currentTier,
  };
}

export async function checkAIRateLimit(
  supabase: SupabaseClient,
  endpoint: string,
): Promise<{ allowed: true } | { allowed: false; errorResponse: NextResponse }> {
  const { data, error } = await supabase.rpc("check_ai_rate_limit", {
    p_endpoint: endpoint,
  });

  if (error || !data || typeof data !== "object") {
    console.error("[checkAIRateLimit] RPC error:", error);
    return {
      allowed: false,
      errorResponse: NextResponse.json(
        { code: "AI_SERVICE_UNAVAILABLE", error: "AI_SERVICE_UNAVAILABLE" },
        { status: 503 },
      ),
    };
  }

  const payload = data as {
    allowed?: boolean;
    code?: string;
    retry_after_seconds?: number;
    limit?: number;
  };

  if (payload.allowed !== true) {
    const code = payload.code || "RATE_LIMIT_EXCEEDED";
    const retryAfter =
      typeof payload.retry_after_seconds === "number" &&
      payload.retry_after_seconds > 0
        ? payload.retry_after_seconds
        : 60;

    return {
      allowed: false,
      errorResponse: NextResponse.json(
        {
          code,
          error: code,
          retryAfterSeconds: retryAfter,
          limit: payload.limit,
        },
        {
          status: code === "UNAUTHORIZED" ? 401 : 429,
          headers:
            code === "UNAUTHORIZED"
              ? undefined
              : { "Retry-After": String(retryAfter) },
        },
      ),
    };
  }

  return { allowed: true };
}

export function handleAIError(err: unknown): NextResponse {
  console.error("[AI Route] Error:", err);
  const message = err instanceof Error ? err.message : "UNKNOWN_ERROR";

  if (
    message.toLowerCase().includes("api key") ||
    message.toLowerCase().includes("apikey") ||
    message.toLowerCase().includes("unauthorized") ||
    message.includes("401")
  ) {
    return NextResponse.json(
      { code: "AI_PROVIDER_UNAVAILABLE", error: "AI_PROVIDER_UNAVAILABLE" },
      { status: 503 },
    );
  }

  return NextResponse.json(
    { code: "AI_INTERNAL_ERROR", error: "AI_INTERNAL_ERROR" },
    { status: 500 },
  );
}

export function handleCreditResult(
  creditResult: {
    allowed: boolean;
    reason?: string;
    used?: number;
    limit?: number;
    remaining?: number;
  } | null,
): NextResponse | null {
  if (!creditResult) {
    return NextResponse.json(
      { code: "AI_SERVICE_UNAVAILABLE", error: "AI_SERVICE_UNAVAILABLE" },
      { status: 500 },
    );
  }

  if (!creditResult.allowed) {
    if (creditResult.reason === "feature_not_available") {
      return NextResponse.json(
        { code: "FEATURE_NOT_AVAILABLE", error: "FEATURE_NOT_AVAILABLE" },
        { status: 403 },
      );
    }

    return NextResponse.json(
      {
        code: "AI_LIMIT_EXCEEDED",
        error: "AI_LIMIT_EXCEEDED",
        used: creditResult.used ?? 0,
        limit: creditResult.limit ?? 0,
        remaining: creditResult.remaining ?? 0,
      },
      { status: 429 },
    );
  }

  return null;
}
