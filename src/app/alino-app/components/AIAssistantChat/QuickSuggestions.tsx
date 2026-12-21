"use client";

import React from "react";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import {
  Calendar,
  IAStars,
  CoinsDollarIcon,
  Crown,
  Clock,
} from "@/components/ui/icons/icons";
import styles from "./AIAssistantChat.module.css";

interface Props {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
}

interface SuggestionItem {
  id: string;
  icon: React.ReactNode;
  labelKey: string;
  promptKey: string;
}

const ICON_STYLE: React.CSSProperties = {
  width: 13,
  height: 13,
  stroke: "currentColor",
  strokeWidth: 2,
  flexShrink: 0,
};

const SUGGESTIONS: SuggestionItem[] = [
  {
    id: "today",
    icon: <Calendar style={ICON_STYLE} />,
    labelKey: "suggestions.todayTasks",
    promptKey: "suggestions.todayTasksPrompt",
  },
  {
    id: "productivity",
    icon: <IAStars style={ICON_STYLE} />,
    labelKey: "suggestions.productivity",
    promptKey: "suggestions.productivityPrompt",
  },
  {
    id: "coins",
    icon: <CoinsDollarIcon style={ICON_STYLE} />,
    labelKey: "suggestions.myCoins",
    promptKey: "suggestions.myCoinsPrompt",
  },
  {
    id: "achievement",
    icon: <Crown style={ICON_STYLE} />,
    labelKey: "suggestions.nextAchievement",
    promptKey: "suggestions.nextAchievementPrompt",
  },
  {
    id: "dueSoon",
    icon: <Clock style={ICON_STYLE} />,
    labelKey: "suggestions.dueSoon",
    promptKey: "suggestions.dueSoonPrompt",
  },
];

export const QuickSuggestions = ({ onSelect, disabled }: Props) => {
  const { t } = useTranslation(["assistant"]);

  return (
    <div className={styles.suggestionsContainer}>
      {SUGGESTIONS.map((s) => (
        <motion.button
          key={s.id}
          className={styles.suggestionChip}
          onClick={() => onSelect(t(s.promptKey))}
          disabled={disabled}
          type="button"
          whileTap={disabled ? undefined : { scale: 0.96 }}
        >
          {s.icon}
          <span>{t(s.labelKey)}</span>
        </motion.button>
      ))}
    </div>
  );
};
