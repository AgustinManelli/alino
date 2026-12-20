"use server";

import { createClient } from "@/utils/supabase/server";
import {
  CompleteOnboardingSchema,
  ONBOARDING_ERROR_CODES,
  OnboardingUsernameSchema,
  normalizeOnboardingErrorCode,
  type CompleteOnboardingInput,
  type OnboardingErrorCode,
} from "./constants";

export interface CheckUsernameResult {
  available: boolean;
  errorCode: OnboardingErrorCode | null;
}

export interface CompleteOnboardingResult {
  data: {
    success: boolean;
    username: string;
    avatar_url: string | null;
    onboarding_completed: boolean;
  } | null;
  errorCode: OnboardingErrorCode | null;
}

export async function checkUsernameAvailabilityAction(
  username: string,
): Promise<CheckUsernameResult> {
  const parsed = OnboardingUsernameSchema.safeParse(username);
  if (!parsed.success) {
    return {
      available: false,
      errorCode: ONBOARDING_ERROR_CODES.INVALID_USERNAME,
    };
  }

  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        available: false,
        errorCode: ONBOARDING_ERROR_CODES.UNAUTHORIZED,
      };
    }

    const { data, error } = await supabase.rpc("check_username_availability", {
      p_username: parsed.data,
    });

    if (error) {
      return {
        available: false,
        errorCode: normalizeOnboardingErrorCode(error.message),
      };
    }

    const payload = data as { available?: boolean; reason?: string | null } | null;
    if (!payload?.available) {
      return {
        available: false,
        errorCode: normalizeOnboardingErrorCode(payload?.reason),
      };
    }

    return { available: true, errorCode: null };
  } catch {
    return {
      available: false,
      errorCode: ONBOARDING_ERROR_CODES.UNKNOWN_ERROR,
    };
  }
}

export async function completeOnboardingAction(
  input: CompleteOnboardingInput,
): Promise<CompleteOnboardingResult> {
  const parsed = CompleteOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    const firstMessage = parsed.error.issues[0]?.message;
    return {
      data: null,
      errorCode:
        firstMessage === ONBOARDING_ERROR_CODES.INVALID_USERNAME
          ? ONBOARDING_ERROR_CODES.INVALID_USERNAME
          : ONBOARDING_ERROR_CODES.INVALID_INPUT,
    };
  }

  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        data: null,
        errorCode: ONBOARDING_ERROR_CODES.UNAUTHORIZED,
      };
    }

    const { data, error } = await supabase.rpc("complete_user_onboarding", {
      p_username: parsed.data.username,
      p_avatar_url: parsed.data.avatarUrl ?? null,
      p_goal: parsed.data.goal ?? null,
      p_role: parsed.data.role ?? null,
      p_referral: parsed.data.referral ?? null,
      p_referral_detail: parsed.data.referralDetail ?? null,
    });

    if (error) {
      return {
        data: null,
        errorCode: normalizeOnboardingErrorCode(error.message),
      };
    }

    return {
      data: data as CompleteOnboardingResult["data"],
      errorCode: null,
    };
  } catch {
    return {
      data: null,
      errorCode: ONBOARDING_ERROR_CODES.UNKNOWN_ERROR,
    };
  }
}
