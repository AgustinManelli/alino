"use client";

import React from "react";
import { ModalBox as ModalBoxRoot } from "./ModalBox";
import { OptionBox } from "./OptionBox";
import styles from "./ModalBox/ModalBox.module.css";

interface ModalBoxContentProps {
  children: React.ReactNode;
  className?: string;
}

const ModalBoxContent = ({ children, className }: ModalBoxContentProps) => {
  return (
    <div className={`${styles.content} ${className || ""}`}>{children}</div>
  );
};

const ModalBoxSeparator = () => {
  return <div className={styles.separator} />;
};

export const ModalBox = Object.assign(ModalBoxRoot, {
  Option: OptionBox,
  Content: ModalBoxContent,
  Separator: ModalBoxSeparator,
});
