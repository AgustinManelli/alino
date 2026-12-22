"use client";

import React, { memo, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { usePomodoroStore } from "@/store/usePomodoroStore";
import { useFloatingLayerStore } from "@/store/useFloatingLayerStore";
import { usePlatformInfoStore } from "@/store/usePlatformInfoStore";
import type { CompanionProps } from "@/types/widgetContract";
import styles from "./MiniIndicator.module.css";

interface Props extends CompanionProps {}

const GRACE_PERIOD_MS = 10000;

export const MiniIndicator = memo(
  ({ onClick, className = "", size = "medium" }: Props) => {
    const {
      timeLeft,
      isRunning,
      mode,
      modes,
      formatTime,
      getProgress,
      toggleTimer,
      resetTimer,
      isActive,
    } = usePomodoroStore();

    const isCurrentlyActive = isActive();
    const corner = useFloatingLayerStore((state) => state.corner);
    const isMobile = usePlatformInfoStore((state) => state.isMobile);
    const panelOnRight = !isMobile && corner === "bottom-left";

    const [shouldShow, setShouldShow] = useState(false);
    const [isHovering, setIsHovering] = useState(false);

    useEffect(() => {
      let graceTimer: NodeJS.Timeout;

      if (isCurrentlyActive || isHovering) {
        setShouldShow(true);
      } else {
        graceTimer = setTimeout(() => {
          setShouldShow(false);
        }, GRACE_PERIOD_MS);
      }

      return () => {
        clearTimeout(graceTimer);
      };
    }, [isCurrentlyActive, isHovering]);

    const formattedTime = useMemo(
      () => formatTime(timeLeft),
      [formatTime, timeLeft]
    );

    const progress = getProgress();
    const currentMode = modes[mode];

    const handleMainClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onClick) {
        onClick();
      }
    };

    const handleToggleTimer = (e: React.MouseEvent) => {
      e.stopPropagation();
      toggleTimer();
    };

    const handleResetTimer = (e: React.MouseEvent) => {
      e.stopPropagation();
      resetTimer();
    };

    return (
      <AnimatePresence initial={false} mode="popLayout">
        {shouldShow && (
          <motion.div
            key="pomodoro-mini-indicator"
            layout
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className={`${styles.container} ${styles[size]} ${styles.visible} ${isRunning ? styles.running : ""} ${panelOnRight ? styles.panelRight : ""} ${className}`}
            onClick={handleMainClick}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            style={{ "--mode-color": currentMode.color } as React.CSSProperties}
          >
            <div className={styles.controlsPanel}>
              <div className={styles.controlsContent}>
                <div className={styles.modeLabel}>{currentMode.label}</div>
                <div className={styles.controlButtons}>
                  <button
                    className={`${styles.controlBtn} ${styles.primaryBtn}`}
                    onClick={handleToggleTimer}
                  >
                    {isRunning ? "Pausar" : "Iniciar"}
                  </button>
                  <button
                    className={`${styles.controlBtn} ${styles.secondaryBtn}`}
                    onClick={handleResetTimer}
                  >
                    Reiniciar
                  </button>
                </div>
              </div>
            </div>

            <div className={styles.timerSection}>
              <div
                className={`${styles.timeDisplay} ${isRunning ? styles.timeRunning : ""}`}
              >
                <div className={styles.timeContainer}>{formattedTime}</div>
              </div>
              <div className={styles.progressContainer}>
                <div className={styles.progressTrack}>
                  <div
                    className={`${styles.progressBar} ${isRunning ? styles.animatedBar : ""}`}
                    style={{
                      width: `${progress}%`,
                      backgroundColor: modes[mode].color,
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }
);
