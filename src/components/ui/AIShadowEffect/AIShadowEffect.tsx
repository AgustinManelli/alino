import React from "react";
import { motion, AnimatePresence } from "motion/react";
import styles from "./AIShadowEffect.module.css";

interface AIShadowEffectProps {
  visible: boolean;
  boxShadow?: string;
  secondaryBoxShadow?: string;
  borderRadius?: string | number;
  className?: string;
  animation?: boolean;
}

export const AIShadowEffect: React.FC<AIShadowEffectProps> = ({
  visible,
  boxShadow,
  secondaryBoxShadow,
  borderRadius,
  className,
  animation = true,
}) => {
  const panelOneStyle: React.CSSProperties = {
    ...(boxShadow ? { boxShadow } : {}),
    ...(borderRadius !== undefined ? { borderRadius } : {}),
  };

  const panelTwoStyle: React.CSSProperties = {
    ...(secondaryBoxShadow ? { boxShadow: secondaryBoxShadow } : {}),
    ...(borderRadius !== undefined ? { borderRadius } : {}),
  };

  const pulseTransition = animation
    ? { duration: 2.8, repeat: Infinity, ease: "easeInOut" as const }
    : { duration: 0 };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className={`${styles.bgContainer} ${className || ""}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <motion.div
            className={styles.panelBgOne}
            style={panelOneStyle}
            animate={animation ? { opacity: [0.6, 1, 0.6] } : { opacity: 1 }}
            transition={pulseTransition}
          />
          <motion.div
            className={styles.panelBgTwo}
            style={panelTwoStyle}
            animate={animation ? { opacity: [0.5, 0.95, 0.5] } : { opacity: 1 }}
            transition={pulseTransition}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
