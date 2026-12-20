import { z } from "zod";

export const ONBOARDING_PATH = "/onboarding";
export const USERNAME_REGEX = /^[a-z0-9_]{3,30}$/;

export const ONBOARDING_ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  USER_NOT_FOUND: "USER_NOT_FOUND",
  ONBOARDING_ALREADY_COMPLETED: "ONBOARDING_ALREADY_COMPLETED",
  INVALID_USERNAME: "INVALID_USERNAME",
  USERNAME_RESERVED: "USERNAME_RESERVED",
  USERNAME_TAKEN: "USERNAME_TAKEN",
  INVALID_INPUT: "INVALID_INPUT",
  REFERRAL_APPLY_FAILED: "REFERRAL_APPLY_FAILED",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
} as const;

export type OnboardingErrorCode =
  (typeof ONBOARDING_ERROR_CODES)[keyof typeof ONBOARDING_ERROR_CODES];

export function normalizeOnboardingErrorCode(raw?: string | null): OnboardingErrorCode {
  if (!raw) return ONBOARDING_ERROR_CODES.UNKNOWN_ERROR;
  const upper = raw.trim().toUpperCase();
  if (Object.values(ONBOARDING_ERROR_CODES).includes(upper as OnboardingErrorCode)) {
    return upper as OnboardingErrorCode;
  }
  return ONBOARDING_ERROR_CODES.UNKNOWN_ERROR;
}

export const OnboardingUsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_REGEX, ONBOARDING_ERROR_CODES.INVALID_USERNAME);

export const CompleteOnboardingSchema = z.object({
  username: OnboardingUsernameSchema,
  avatarUrl: z.string().trim().max(500).nullable().optional(),
  goal: z.string().trim().max(60).nullable().optional(),
  role: z.string().trim().max(60).nullable().optional(),
  referral: z.string().trim().max(60).nullable().optional(),
  referralDetail: z.string().trim().max(120).nullable().optional(),
});

export type CompleteOnboardingInput = z.infer<typeof CompleteOnboardingSchema>;
