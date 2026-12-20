"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Blobatar } from "@blobatar/react";
import { happy, wink, love, type Expression } from "blobatar/expression";

import "blobatar/motion.css";

import {
  AvatarSelector,
  type AvatarSourceType,
} from "@/components/features/avatar-selector/avatar-selector";
import { WindowComponent } from "@/components/ui/WindowComponent";
import { LoadingIcon } from "@/components/ui/icons/icons";
import { applyReferralCodeAction } from "@/lib/api/user/actions";
import { DEFAULT_AUTH_REDIRECT } from "@/lib/auth/constants";
import {
  checkUsernameAvailabilityAction,
  completeOnboardingAction,
} from "@/lib/onboarding/actions";
import type { OnboardingMessages } from "@/lib/onboarding/i18n";
import { clearStoredReferralCode } from "@/lib/utils/referral";
import { customToast } from "@/lib/toasts";

import { UsernameInput } from "./components/UsernameInput";
import {
  OnboardingPreferencesStep,
  type OnboardingSurveyPayload,
} from "./components/OnboardingPreferencesStep";
import styles from "./Onboarding.module.css";

interface OnboardingClientProps {
  initialUsername: string;
  oauthAvatar: string | null;
  oauthProvider: string | null;
  messages: OnboardingMessages;
}

export function OnboardingClient({
  initialUsername,
  oauthAvatar,
  oauthProvider,
  messages,
}: OnboardingClientProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [finish, setFinish] = useState<boolean>(false);
  const [isExiting, setIsExiting] = useState<boolean>(false);
  const [celebrationSeed, setCelebrationSeed] = useState<string>("");
  const [celebrationExpression, setCelebrationExpression] =
    useState<Expression>(happy);

  const timersRef = useRef<NodeJS.Timeout[]>([]);

  const [typedUsername, setTypedUsername] = useState<string>(initialUsername);
  const [selectedAvatarType, setSelectedAvatarType] =
    useState<AvatarSourceType>("blobatar");
  const [variantSeed, setVariantSeed] = useState<number>(0);
  const [customAvatar, setCustomAvatar] = useState<string | null>(null);

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const handleRandomizeVariant = useCallback(() => {
    setVariantSeed((prev) => prev + 1);
  }, []);

  const getComputedAvatarUrl = (username: string): string | null => {
    const effectiveSeed =
      variantSeed > 0 ? `${username}-${variantSeed}` : username;

    if (selectedAvatarType === "blobatar") {
      return `blobatar:${effectiveSeed}`;
    }
    if (selectedAvatarType === "oauth") {
      return oauthAvatar;
    }
    return customAvatar;
  };

  const onStep1Submit = async (username: string): Promise<string | null> => {
    setFormError(null);
    const result = await checkUsernameAvailabilityAction(username);

    if (!result.available) {
      const code = result.errorCode ?? "UNKNOWN_ERROR";
      return messages.errors[code] ?? messages.errors.UNKNOWN_ERROR;
    }

    setTypedUsername(username);
    setStep(2);
    return null;
  };

  const navigateToApp = useCallback(() => {
    window.location.replace(DEFAULT_AUTH_REDIRECT);
  }, []);

  const handleFinalize = async (data: OnboardingSurveyPayload | null) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setFormError(null);

    const effectiveUsername = (typedUsername || initialUsername)
      .trim()
      .toLowerCase();
    const effectiveSeed =
      variantSeed > 0
        ? `${effectiveUsername}-${variantSeed}`
        : effectiveUsername;
    const finalAvatarUrl = getComputedAvatarUrl(effectiveUsername);

    try {
      const result = await completeOnboardingAction({
        username: effectiveUsername,
        avatarUrl: finalAvatarUrl,
        goal: data?.goal ?? null,
        role: data?.role ?? null,
        referral: data?.referral ?? null,
        referralDetail: data?.referralDetail ?? null,
      });

      if (result.errorCode) {
        const code = result.errorCode;
        const errorText =
          messages.errors[code] ?? messages.errors.UNKNOWN_ERROR;
        setFormError(errorText);
        customToast.error(messages.errors.title, errorText);
        if (
          code === "USERNAME_TAKEN" ||
          code === "INVALID_USERNAME" ||
          code === "USERNAME_RESERVED"
        ) {
          setStep(1);
        }
        return;
      }

      if (data?.referralCode) {
        const refResult = await applyReferralCodeAction(data.referralCode);
        if (refResult?.error) {
          customToast.warning(
            messages.errors.title,
            messages.errors.REFERRAL_APPLY_FAILED,
          );
        }
        clearStoredReferralCode();
      }

      setCelebrationSeed(effectiveSeed);
      setFinish(true);

      if (selectedAvatarType === "blobatar") {
        setCelebrationExpression(happy);
        timersRef.current.push(
          setTimeout(() => setCelebrationExpression(wink), 700),
          setTimeout(() => setCelebrationExpression(love), 1400),
          setTimeout(() => setIsExiting(true), 2200),
          setTimeout(() => navigateToApp(), 2650),
        );
      } else {
        timersRef.current.push(
          setTimeout(() => setIsExiting(true), 1500),
          setTimeout(() => navigateToApp(), 1950),
        );
      }
    } catch {
      customToast.error(messages.errors.title, messages.errors.UNKNOWN_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      className={styles.initialUserConfigurationContainer}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <AnimatePresence mode="wait">
        {finish && (
          <motion.div
            key="onboarding-celebration"
            className={styles.celebrationWrapper}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={
              isExiting
                ? { opacity: 0, scale: 0.96, y: -10 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            {selectedAvatarType === "blobatar" && (
              <motion.div
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{
                  scale: [0.4, 1.18, 0.96, 1],
                  opacity: 1,
                  rotate: [0, -6, 6, 0],
                }}
                transition={{ duration: 0.65, ease: "easeOut" }}
              >
                <Blobatar
                  name={celebrationSeed || typedUsername || "alino"}
                  size={156}
                  animate="always"
                  expression={celebrationExpression}
                />
              </motion.div>
            )}

            <div className={styles.celebrationTextGroup}>
              <motion.h1
                className={styles.initialText}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                {messages.welcomeTitle}
              </motion.h1>

              <motion.div
                className={styles.preparingRow}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.35 }}
              >
                <LoadingIcon className={styles.preparingLoader} />
                <span>{messages.preparingWorkspace}</span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!finish && (
          <WindowComponent
            windowTitle={
              step === 1 ? messages.welcomeTitle : messages.customizeTitle
            }
            closeAction={false}
            adaptative={{ height: "auto", maxWidth: "520px" }}
            bgBlur={true}
            id="initial-user-configuration-popup"
          >
            <AnimatePresence mode="wait">
              {step === 1 ? (
                <motion.div
                  key="step-1"
                  className={styles.container}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <section className={styles.textsContainer}>
                    <p className={styles.subtitle}>{messages.subtitle}</p>
                  </section>

                  <AvatarSelector
                    username={typedUsername || initialUsername || "alino"}
                    oauthAvatar={oauthAvatar}
                    oauthProvider={oauthProvider}
                    customAvatar={customAvatar}
                    onCustomAvatarChange={setCustomAvatar}
                    selectedType={selectedAvatarType}
                    onTypeChange={setSelectedAvatarType}
                    variantSeed={variantSeed}
                    onRandomizeVariant={handleRandomizeVariant}
                  />

                  <UsernameInput
                    initialValue={typedUsername || initialUsername}
                    messages={messages}
                    onChangeValue={setTypedUsername}
                    onSubmit={onStep1Submit}
                    externalError={formError}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <OnboardingPreferencesStep
                    avatarUrl={getComputedAvatarUrl(
                      typedUsername || initialUsername || "alino",
                    )}
                    username={typedUsername || initialUsername || "alino"}
                    messages={messages}
                    onBack={() => setStep(1)}
                    onSubmit={handleFinalize}
                    onSkip={() => handleFinalize(null)}
                    isSubmitting={isSubmitting}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </WindowComponent>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
