"use client";

import React, { useEffect } from "react";
import { motion } from "motion/react";
import { useFloatingLayerStore } from "@/store/useFloatingLayerStore";
import { usePlatformInfoStore } from "@/store/usePlatformInfoStore";
import styles from "./FloatingLayer.module.css";

interface FloatingLayerProps {
  children: React.ReactNode;
}

export const FloatingLayer = ({ children }: FloatingLayerProps) => {
  const corner = useFloatingLayerStore((s) => s.corner);
  const hydrateCorner = useFloatingLayerStore((s) => s.hydrateCorner);
  const isMobile = usePlatformInfoStore((s) => s.isMobile);

  useEffect(() => {
    hydrateCorner();
  }, [hydrateCorner]);

  const effectiveCorner = isMobile ? "bottom-right" : corner;

  return (
    <motion.div
      layout
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      className={`${styles.floatingLayer} ${
        effectiveCorner === "bottom-left"
          ? styles.cornerLeft
          : styles.cornerRight
      }`}
      data-floating-corner={effectiveCorner}
    >
      <div className={styles.dockItems}>{children}</div>
    </motion.div>
  );
};
