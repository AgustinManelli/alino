"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";

import { LoadingIcon } from "@/components/ui/icons/icons";
import { USERNAME_REGEX } from "@/lib/onboarding/constants";
import type { OnboardingMessages } from "@/lib/onboarding/i18n";
import styles from "./UsernameInput.module.css";

interface UsernameInputProps {
  initialValue?: string;
  messages: OnboardingMessages;
  onSubmit: (username: string) => Promise<string | null>;
  onChangeValue?: (username: string) => void;
  disabled?: boolean;
  externalError?: string | null;
}

export const UsernameInput = ({
  initialValue = "",
  messages,
  onSubmit,
  onChangeValue,
  disabled = false,
  externalError = null,
}: UsernameInputProps) => {
  const [username, setUsername] = useState<string>(initialValue);
  const [error, setError] = useState<string | null>(externalError);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (externalError) {
      setError(externalError);
    }
  }, [externalError]);

  const handleSubmit = async () => {
    if (disabled || loading) return;

    setError(null);
    const cleaned = username.trim().toLowerCase();

    if (!USERNAME_REGEX.test(cleaned)) {
      setError(messages.username.invalid);
      return;
    }

    setLoading(true);
    try {
      const resultError = await onSubmit(cleaned);
      if (resultError) {
        setError(resultError);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      className={styles.alinoUsernameInputWrapper}
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
    >
      <div className={styles.container}>
        <div
          className={styles.alinoUsernameInput}
          role="group"
          aria-label={messages.username.placeholder}
        >
          <span className={styles.alinoAt} aria-hidden>
            @
          </span>
          <input
            className={styles.alinoInputField}
            value={username}
            onChange={(ev) => {
              const val = ev.target.value;
              setUsername(val);
              onChangeValue?.(val);
              if (error) setError(null);
            }}
            placeholder={messages.username.placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "username-error" : undefined}
            disabled={disabled || loading}
            inputMode="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>

        <motion.button
          type="submit"
          className={styles.alinoSubmitBtn}
          disabled={disabled || loading}
          whileTap={disabled || loading ? undefined : { scale: 0.97 }}
        >
          {loading ? (
            <LoadingIcon
              style={{
                width: "20px",
                height: "20px",
                stroke: "#ffffff",
                strokeWidth: 3,
              }}
            />
          ) : (
            messages.username.continue
          )}
        </motion.button>
      </div>

      {error && (
        <p id="username-error" className={styles.alinoError} role="alert">
          {error}
        </p>
      )}
    </form>
  );
};
