"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Blobatar } from "@blobatar/react";
import { gaze, type Gaze } from "blobatar/gaze";
import {
  idle,
  happy,
  wink,
  love,
  type Expression,
} from "blobatar/expression";
import "blobatar/motion.css";
import "blobatar/gaze.css";

import {
  ArrowLeft,
  WorkProjectsIcon,
  StudyUniversityIcon,
  PersonalOrganizationIcon,
  TeamCollaborationIcon,
  SendIcon,
} from "@/components/ui/icons/icons";
import { UserAvatar } from "@/components/ui/UserAvatar/UserAvatar";
import { getStoredReferralCode } from "@/lib/utils/referral";
import { getBlobatarSeed } from "@/lib/utils/avatar";
import type { OnboardingMessages } from "@/lib/onboarding/i18n";
import styles from "./OnboardingPreferencesStep.module.css";

export interface OnboardingSurveyPayload {
  goal: string | null;
  role: string | null;
  referral: string | null;
  referralDetail?: string | null;
  referralCode?: string | null;
}

interface OnboardingPreferencesStepProps {
  avatarUrl: string | null;
  username: string;
  messages: OnboardingMessages;
  onBack: () => void;
  onSubmit: (data: OnboardingSurveyPayload) => void;
  onSkip: () => void;
  isSubmitting?: boolean;
}

export const OnboardingPreferencesStep = ({
  avatarUrl,
  username,
  messages,
  onBack,
  onSubmit,
  onSkip,
  isSubmitting = false,
}: OnboardingPreferencesStepProps) => {
  const blobatarSeed = useMemo(
    () => getBlobatarSeed(avatarUrl, username),
    [avatarUrl, username],
  );
  const isBlobatar = Boolean(blobatarSeed);

  const [currentSubStep, setCurrentSubStep] = useState<1 | 2 | 3>(1);
  const [selectedGoal, setSelectedGoal] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [selectedReferral, setSelectedReferral] = useState<string | null>(null);
  const [referralDetail, setReferralDetail] = useState<string>("");
  const [referralCodeInput, setReferralCodeInput] = useState<string>("");

  const [companionExpression, setCompanionExpression] =
    useState<Expression>(idle);
  const expressionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const companionContainerRef = useRef<HTMLDivElement | null>(null);
  const gazeDriverRef = useRef<Gaze | null>(null);

  const attachGaze = useCallback(() => {
    const container = companionContainerRef.current;
    if (!container) return;
    const svg = container.querySelector("svg");
    if (!svg || !(svg instanceof SVGSVGElement)) return;

    if (gazeDriverRef.current) {
      gazeDriverRef.current.stop();
      gazeDriverRef.current = null;
    }

    svg.style.setProperty("--mo-track-travel", "3px");
    gazeDriverRef.current = gaze(svg, { target: "pointer" });
  }, []);

  const setCompanionRef = useCallback(
    (node: HTMLDivElement | null) => {
      companionContainerRef.current = node;
      if (node && isBlobatar) {
        attachGaze();
        requestAnimationFrame(() => {
          attachGaze();
        });
      }
    },
    [attachGaze, isBlobatar],
  );

  useEffect(() => {
    const stored = getStoredReferralCode();
    if (stored) {
      setReferralCodeInput(stored);
      setSelectedReferral("friend");
    }
  }, []);

  useEffect(() => {
    return () => {
      if (gazeDriverRef.current) {
        gazeDriverRef.current.stop();
        gazeDriverRef.current = null;
      }
      if (expressionTimerRef.current) {
        clearTimeout(expressionTimerRef.current);
      }
    };
  }, []);

  const triggerReaction = (expr: Expression) => {
    setCompanionExpression(expr);
    if (expressionTimerRef.current) clearTimeout(expressionTimerRef.current);
    expressionTimerRef.current = setTimeout(() => {
      setCompanionExpression(idle);
    }, 1100);
  };

  const p = messages.preferences;

  const goals = [
    {
      id: "work",
      title: p.goals.workTitle,
      desc: p.goals.workDesc,
      icon: <WorkProjectsIcon className={styles.cardIcon} />,
    },
    {
      id: "study",
      title: p.goals.studyTitle,
      desc: p.goals.studyDesc,
      icon: <StudyUniversityIcon className={styles.cardIcon} />,
    },
    {
      id: "personal",
      title: p.goals.personalTitle,
      desc: p.goals.personalDesc,
      icon: <PersonalOrganizationIcon className={styles.cardIcon} />,
    },
    {
      id: "team",
      title: p.goals.teamTitle,
      desc: p.goals.teamDesc,
      icon: <TeamCollaborationIcon className={styles.cardIcon} />,
    },
  ];

  const roles = [
    { id: "dev", label: p.roles.dev },
    { id: "design", label: p.roles.design },
    { id: "business", label: p.roles.business },
    { id: "student", label: p.roles.student },
    { id: "other", label: p.roles.other },
  ];

  const referrals = [
    { id: "friend", label: p.referrals.friend },
    { id: "social", label: p.referrals.social },
    { id: "google", label: p.referrals.google },
    { id: "other", label: p.referrals.other },
  ];

  const handleBack = () => {
    if (currentSubStep === 1) {
      onBack();
    } else {
      setCurrentSubStep((prev) => (prev - 1) as 1 | 2 | 3);
    }
  };

  const handleNext = () => {
    if (currentSubStep === 1 && selectedGoal) {
      setCurrentSubStep(2);
    } else if (currentSubStep === 2 && selectedRole) {
      setCurrentSubStep(3);
    }
  };

  const handleFinalSubmit = () => {
    onSubmit({
      goal: selectedGoal,
      role: selectedRole,
      referral: selectedReferral,
      referralDetail:
        selectedReferral === "other" ? referralDetail.trim() || null : null,
      referralCode: referralCodeInput.trim().replace(/^@/, "") || null,
    });
  };

  const stepBadgeLabel = p.stepBadge.replace(
    "{{current}}",
    String(currentSubStep),
  );

  return (
    <div className={styles.stepContainer}>
      <div className={styles.headerBar}>
        <div className={styles.headerLeft}>
          <button
            type="button"
            className={styles.backButton}
            onClick={handleBack}
            aria-label={p.backAria}
            title={p.backTitle}
          >
            <ArrowLeft style={{ width: "16px", height: "16px" }} />
          </button>
          <span className={styles.stepBadge}>{stepBadgeLabel}</span>
        </div>

        <div
          ref={setCompanionRef}
          className={styles.companionWrapper}
          title={isBlobatar ? p.companionTitle : p.avatarTitle}
        >
          {isBlobatar && blobatarSeed ? (
            <Blobatar
              name={blobatarSeed}
              size={42}
              animate="always"
              expression={companionExpression}
            />
          ) : (
            <UserAvatar avatarUrl={avatarUrl} size={42} />
          )}
        </div>
      </div>

      <div className={styles.progressBarWrapper}>
        <div
          className={`${styles.progressSegment} ${currentSubStep >= 1 ? styles.progressSegmentActive : ""}`}
        />
        <div
          className={`${styles.progressSegment} ${currentSubStep >= 2 ? styles.progressSegmentActive : ""}`}
        />
        <div
          className={`${styles.progressSegment} ${currentSubStep >= 3 ? styles.progressSegmentActive : ""}`}
        />
      </div>

      <AnimatePresence mode="wait">
        {currentSubStep === 1 && (
          <motion.div
            key="substep-1"
            className={styles.questionBlock}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className={styles.questionHeader}>
              <h3 className={styles.questionTitle}>{p.goals.title}</h3>
              <p className={styles.questionDesc}>{p.goals.description}</p>
            </div>

            <div className={styles.cardsGrid}>
              {goals.map((item) => {
                const isSelected = selectedGoal === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    className={`${styles.optionCard} ${isSelected ? styles.optionCardSelected : ""}`}
                    onClick={() => {
                      setSelectedGoal(item.id);
                      triggerReaction(happy);
                    }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className={styles.cardHeader}>
                      {item.icon}
                      <span className={styles.cardTitle}>{item.title}</span>
                    </div>
                    <p className={styles.cardDesc}>{item.desc}</p>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}

        {currentSubStep === 2 && (
          <motion.div
            key="substep-2"
            className={styles.questionBlock}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className={styles.questionHeader}>
              <h3 className={styles.questionTitle}>{p.roles.title}</h3>
              <p className={styles.questionDesc}>{p.roles.description}</p>
            </div>

            <div className={styles.optionsList}>
              {roles.map((r) => {
                const isSelected = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className={`${styles.listOptionItem} ${isSelected ? styles.listOptionItemSelected : ""}`}
                    onClick={() => {
                      setSelectedRole(r.id);
                      triggerReaction(wink);
                    }}
                  >
                    <span>{r.label}</span>
                    <div
                      className={`${styles.radioDot} ${isSelected ? styles.radioDotSelected : ""}`}
                    >
                      {isSelected && <div className={styles.radioDotInner} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {currentSubStep === 3 && (
          <motion.div
            key="substep-3"
            className={styles.questionBlock}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className={styles.questionHeader}>
              <h3 className={styles.questionTitle}>{p.referrals.title}</h3>
              <p className={styles.questionDesc}>{p.referrals.description}</p>
            </div>

            <div className={styles.optionsList}>
              {referrals.map((ref) => {
                const isSelected = selectedReferral === ref.id;
                return (
                  <React.Fragment key={ref.id}>
                    <button
                      type="button"
                      className={`${styles.listOptionItem} ${isSelected ? styles.listOptionItemSelected : ""}`}
                      onClick={() => {
                        setSelectedReferral(ref.id);
                        triggerReaction(love);
                      }}
                    >
                      <span>{ref.label}</span>
                      <div
                        className={`${styles.radioDot} ${isSelected ? styles.radioDotSelected : ""}`}
                      >
                        {isSelected && <div className={styles.radioDotInner} />}
                      </div>
                    </button>

                    {ref.id === "friend" && (
                      <AnimatePresence>
                        {selectedReferral === "friend" && (
                          <motion.div
                            className={styles.referralFriendWrapper}
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.2 }}
                          >
                            <div className={styles.referralInputGroup}>
                              <input
                                type="text"
                                className={styles.referralFriendField}
                                placeholder={p.referrals.codePlaceholder}
                                value={referralCodeInput}
                                onChange={(e) => {
                                  const raw = e.target.value
                                    .toUpperCase()
                                    .replace(/[^A-Z0-9]/g, "");
                                  setReferralCodeInput(raw);
                                }}
                                maxLength={12}
                                autoFocus={!referralCodeInput}
                              />
                            </div>
                            <span className={styles.referralHelperText}>
                              {p.referrals.codeHelper}
                            </span>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}

                    {ref.id === "other" && (
                      <AnimatePresence>
                        {selectedReferral === "other" && (
                          <motion.div
                            className={styles.otherInputWrapper}
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.2 }}
                          >
                            <input
                              type="text"
                              className={styles.otherInputField}
                              placeholder={p.referrals.otherPlaceholder}
                              value={referralDetail}
                              onChange={(e) => setReferralDetail(e.target.value)}
                              maxLength={100}
                              autoFocus
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={styles.actionsBar}>
        <button
          type="button"
          className={styles.btnSkip}
          onClick={onSkip}
          disabled={isSubmitting}
        >
          {p.skip}
        </button>

        <div className={styles.actionsRight}>
          {currentSubStep < 3 ? (
            <button
              type="button"
              className={`${styles.btnNext} ${(currentSubStep === 1 && selectedGoal) || (currentSubStep === 2 && selectedRole) ? styles.btnNextActive : ""}`}
              onClick={handleNext}
              disabled={
                isSubmitting ||
                (currentSubStep === 1 && !selectedGoal) ||
                (currentSubStep === 2 && !selectedRole)
              }
            >
              <span>{p.next}</span>
            </button>
          ) : (
            <button
              type="button"
              className={styles.btnSubmit}
              onClick={handleFinalSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                p.saving
              ) : (
                <>
                  <span>{p.submit}</span>
                  <SendIcon style={{ width: "15px", height: "15px" }} />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
