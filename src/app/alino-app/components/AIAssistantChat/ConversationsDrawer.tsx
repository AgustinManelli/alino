"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Cross,
  PlusBoxIcon,
  DeleteIcon,
  ListIcon,
  Config,
} from "@/components/ui/icons/icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { Switch } from "@/components/ui/Switch";
import { getFeatureUsageAction } from "@/lib/api/user/actions";
import { AI_FEATURE_KEY } from "@/lib/ai/creditCosts";
import { useUserDataStore } from "@/store/useUserDataStore";
import { customToast } from "@/lib/toasts";
import styles from "./AIAssistantChat.module.css";

export interface AssistantChatPreferences {
  proactiveTips: boolean;
  showTimestamps: boolean;
  enterToSend: boolean;
}

interface ConversationItem {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onClearCurrentChat: () => Promise<void> | void;
  preferences: AssistantChatPreferences;
  onUpdatePreferences: (patch: Partial<AssistantChatPreferences>) => void;
}

type DrawerView = "chats" | "settings";

export const ConversationsDrawer = ({
  isOpen,
  onClose,
  currentConversationId,
  onSelectConversation,
  onNewChat,
  onClearCurrentChat,
  preferences,
  onUpdatePreferences,
}: Props) => {
  const { t } = useTranslation(["assistant"]);
  const [view, setView] = useState<DrawerView>("chats");
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  const aiUsage = useUserDataStore((s) => s.aiUsage);
  const setAIUsage = useUserDataStore((s) => s.setAIUsage);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasLoadedOnceRef = useRef(false);

  const loadAIUsageSilently = useCallback(async () => {
    try {
      const res = await getFeatureUsageAction(AI_FEATURE_KEY);
      if (res.data) {
        setAIUsage(res.data);
      }
    } catch (err: unknown) {
      console.warn("[ConversationsDrawer] Error loading AI usage:", err);
    }
  }, [setAIUsage]);

  const fetchConversations = useCallback(
    async (pageToLoad: number, append = false, silent = false) => {
      if (!silent) {
        if (pageToLoad === 0) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }
      }

      try {
        const res = await fetch(
          `/api/ai/chat?type=conversations&page=${pageToLoad}&limit=15`,
        );
        if (!res.ok) return;

        const data = await res.json();
        const items = (data.conversations || []) as ConversationItem[];

        if (append) {
          setConversations((prev) => [...prev, ...items]);
        } else {
          setConversations(items);
        }

        setHasMore(Boolean(data.hasMore));
        setPage(pageToLoad);
        hasLoadedOnceRef.current = true;
      } catch (err: unknown) {
        console.warn("[ConversationsDrawer] Error fetching conversations:", err);
      } finally {
        if (!silent) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (isOpen) {
      if (!hasLoadedOnceRef.current) {
        void fetchConversations(0, false, false);
      } else {
        void fetchConversations(0, false, true);
      }
      void loadAIUsageSilently();
    } else {
      setView("chats");
      setConfirmDeleteAll(false);
    }
  }, [isOpen, fetchConversations, loadAIUsageSilently]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      if (view === "settings") {
        setView("chats");
        setConfirmDeleteAll(false);
      } else {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, view, onClose]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, clientHeight, scrollHeight } = e.currentTarget;
    if (
      scrollHeight - (scrollTop + clientHeight) < 40 &&
      hasMore &&
      !loadingMore &&
      !loading
    ) {
      fetchConversations(page + 1, true);
    }
  };

  const handleDeleteConversation = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (deletingId) return;

    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/ai/chat?conversationId=${encodeURIComponent(id)}&deleteConversation=true`,
        { method: "DELETE" },
      );

      if (!res.ok) throw new Error("DELETE_CONVERSATION_FAILED");

      setConversations((prev) => prev.filter((c) => c.id !== id));
      customToast.success(t("chatDeleted"));

      if (id === currentConversationId) {
        onNewChat();
      }
    } catch {
      customToast.error(t("actionError"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteAll = async () => {
    if (deletingAll) return;
    setDeletingAll(true);
    try {
      const res = await fetch("/api/ai/chat?deleteAll=true", {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("DELETE_ALL_FAILED");
      setConversations([]);
      setConfirmDeleteAll(false);
      onNewChat();
      customToast.success(t("historyCleared"));
    } catch {
      customToast.error(t("actionError"));
    } finally {
      setDeletingAll(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const monthlyLimit = aiUsage?.limit ?? 0;
  const usedCredits = aiUsage?.used ?? 0;
  const extraRemaining = aiUsage?.extra_remaining ?? 0;
  const totalRemaining = (aiUsage?.remaining ?? 0) + extraRemaining;
  const isUnlimited = monthlyLimit >= 9999999;
  const remainingPct =
    !isUnlimited && monthlyLimit > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(((aiUsage?.remaining ?? 0) / monthlyLimit) * 100),
          ),
        )
      : 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.drawerOverlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.aside
            className={styles.drawerContent}
            initial={{ x: -24, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            aria-label={
              view === "settings"
                ? t("settings.title", { defaultValue: "Configuración" })
                : t("conversationsTitle")
            }
          >
            <div className={styles.drawerHeader}>
              <div className={styles.drawerTitleWrapper}>
                {view === "settings" ? (
                  <button
                    type="button"
                    className={styles.drawerCloseBtn}
                    onClick={() => {
                      setView("chats");
                      setConfirmDeleteAll(false);
                    }}
                    aria-label={t("settings.back", { defaultValue: "Volver" })}
                  >
                    <ArrowLeft style={{ width: 15, height: 15, stroke: "currentColor", strokeWidth: 2 }} />
                  </button>
                ) : (
                  <ListIcon style={{ width: 16, height: 16 }} />
                )}
                <span className={styles.drawerTitle}>
                  {view === "settings"
                    ? t("settings.title", { defaultValue: "Configuración" })
                    : t("conversationsTitle")}
                </span>
              </div>
              <button
                className={styles.drawerCloseBtn}
                onClick={onClose}
                type="button"
                aria-label={t("close")}
              >
                <Cross style={{ width: 13, height: 13 }} />
              </button>
            </div>

            <AnimatePresence mode="wait">
              {view === "chats" ? (
                <motion.div
                  key="drawer-chats"
                  className={styles.drawerViewBody}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.16 }}
                >
                  <div className={styles.drawerActionWrapper}>
                    <button
                      className={styles.newChatBtn}
                      onClick={() => {
                        onNewChat();
                        onClose();
                      }}
                      type="button"
                    >
                      <PlusBoxIcon style={{ width: 16, height: 16 }} />
                      <span>{t("newChat")}</span>
                    </button>
                  </div>

                  <div
                    className={styles.drawerList}
                    ref={containerRef}
                    onScroll={handleScroll}
                  >
                    {loading ? (
                      <div className={styles.drawerSkeletonList}>
                        {[0, 0.08, 0.16, 0.24, 0.32].map((delay, idx) => (
                          <Skeleton
                            key={idx}
                            delay={delay}
                            style={{
                              width: "100%",
                              height: "48px",
                              borderRadius: "10px",
                            }}
                          />
                        ))}
                      </div>
                    ) : conversations.length === 0 ? (
                      <div className={styles.drawerEmpty}>
                        <p>{t("noHistory")}</p>
                      </div>
                    ) : (
                      conversations.map((c) => {
                        const isActive = c.id === currentConversationId;
                        const isDeleting = deletingId === c.id;

                        return (
                          <div
                            key={c.id}
                            className={`${styles.drawerItem} ${isActive ? styles.drawerItemActive : ""}`}
                            onClick={() => {
                              onSelectConversation(c.id);
                              onClose();
                            }}
                          >
                            <div className={styles.drawerItemText}>
                              <span className={styles.drawerItemTitle}>
                                {c.title || t("newChat")}
                              </span>
                              <span className={styles.drawerItemDate}>
                                {formatDate(c.updated_at || c.created_at)}
                              </span>
                            </div>
                            <button
                              className={styles.drawerItemDelete}
                              onClick={(e) => handleDeleteConversation(e, c.id)}
                              disabled={isDeleting}
                              type="button"
                              aria-label={t("clearHistory")}
                            >
                              <DeleteIcon style={{ width: 13, height: 13 }} />
                            </button>
                          </div>
                        );
                      })
                    )}

                    {loadingMore && (
                      <div className={styles.drawerSkeletonList}>
                        <Skeleton
                          style={{
                            width: "100%",
                            height: "44px",
                            borderRadius: "10px",
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className={styles.drawerFooter}>
                    <button
                      type="button"
                      className={styles.drawerSettingsToggle}
                      onClick={() => setView("settings")}
                    >
                      <Config
                        style={{
                          width: 15,
                          height: 15,
                          stroke: "currentColor",
                          strokeWidth: 2,
                        }}
                      />
                      <span>
                        {t("settings.title", { defaultValue: "Configuración" })}
                      </span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="drawer-settings"
                  className={styles.drawerViewBody}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.16 }}
                >
                  <div className={styles.drawerSettingsScroll}>
                    <section className={styles.drawerCreditsSection}>
                      <div className={styles.drawerCreditsCard}>
                        <span className={styles.drawerCreditsLabel}>
                          {t("settings.creditsLabel", {
                            defaultValue: "Créditos de IA",
                          })}
                        </span>
                        <span className={styles.drawerCreditsValue}>
                          {isUnlimited
                            ? t("settings.unlimited", {
                                defaultValue: "Ilimitado",
                              })
                            : `${totalRemaining} / ${monthlyLimit}`}
                        </span>
                      </div>

                      {!isUnlimited && (
                        <>
                          <div className={styles.drawerCreditsBarTrack}>
                            <div
                              className={styles.drawerCreditsBarFill}
                              style={{ width: `${remainingPct}%` }}
                            />
                          </div>
                          <span className={styles.drawerCreditsMeta}>
                            {t("settings.usedThisPeriod", {
                              defaultValue: "Usados este período: {{used}}",
                              used: usedCredits,
                            })}
                            {extraRemaining > 0
                              ? ` · +${extraRemaining} extra`
                              : ""}
                          </span>
                        </>
                      )}
                    </section>

                    <section className={styles.drawerPrefsSection}>
                      <span className={styles.drawerSectionLabel}>
                        {t("settings.preferences", {
                          defaultValue: "Preferencias",
                        })}
                      </span>

                      <div className={styles.drawerToggleRow}>
                        <div className={styles.drawerToggleText}>
                          <span className={styles.drawerToggleTitle}>
                            {t("settings.proactiveTips", {
                              defaultValue: "Sugerencias proactivas",
                            })}
                          </span>
                          <span className={styles.drawerToggleDesc}>
                            {t("settings.proactiveTipsDesc", {
                              defaultValue: "Mostrar burbuja con tips de Alino",
                            })}
                          </span>
                        </div>
                        <Switch
                          value={preferences.proactiveTips}
                          action={() =>
                            onUpdatePreferences({
                              proactiveTips: !preferences.proactiveTips,
                            })
                          }
                        />
                      </div>

                      <div className={styles.drawerToggleRow}>
                        <div className={styles.drawerToggleText}>
                          <span className={styles.drawerToggleTitle}>
                            {t("settings.showTimestamps", {
                              defaultValue: "Hora en mensajes",
                            })}
                          </span>
                          <span className={styles.drawerToggleDesc}>
                            {t("settings.showTimestampsDesc", {
                              defaultValue: "Mostrar la hora de cada mensaje",
                            })}
                          </span>
                        </div>
                        <Switch
                          value={preferences.showTimestamps}
                          action={() =>
                            onUpdatePreferences({
                              showTimestamps: !preferences.showTimestamps,
                            })
                          }
                        />
                      </div>

                      <div className={styles.drawerToggleRow}>
                        <div className={styles.drawerToggleText}>
                          <span className={styles.drawerToggleTitle}>
                            {t("settings.enterToSend", {
                              defaultValue: "Enviar con Enter",
                            })}
                          </span>
                          <span className={styles.drawerToggleDesc}>
                            {t("settings.enterToSendDesc", {
                              defaultValue: "Desactivado: Ctrl/Cmd + Enter",
                            })}
                          </span>
                        </div>
                        <Switch
                          value={preferences.enterToSend}
                          action={() =>
                            onUpdatePreferences({
                              enterToSend: !preferences.enterToSend,
                            })
                          }
                        />
                      </div>
                    </section>

                    <section className={styles.drawerDangerSection}>
                      <span className={styles.drawerSectionLabel}>
                        {t("settings.dataManagement", {
                          defaultValue: "Datos del asistente",
                        })}
                      </span>

                      <button
                        type="button"
                        className={styles.drawerSecondaryBtn}
                        onClick={() => {
                          void onClearCurrentChat();
                          onClose();
                        }}
                        disabled={!currentConversationId}
                      >
                        <span>
                          {t("clearHistory", {
                            defaultValue: "Limpiar chat actual",
                          })}
                        </span>
                      </button>

                      {confirmDeleteAll ? (
                        <div className={styles.drawerDeleteConfirmRow}>
                          <button
                            type="button"
                            className={styles.drawerDangerBtn}
                            onClick={() => void handleDeleteAll()}
                            disabled={deletingAll}
                          >
                            {deletingAll
                              ? t("settings.deleting", {
                                  defaultValue: "Eliminando...",
                                })
                              : t("confirmation.confirm")}
                          </button>
                          <button
                            type="button"
                            className={styles.drawerCancelSmallBtn}
                            onClick={() => setConfirmDeleteAll(false)}
                            disabled={deletingAll}
                          >
                            {t("confirmation.cancel")}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={styles.drawerDeleteAllBtn}
                          onClick={() => setConfirmDeleteAll(true)}
                          disabled={conversations.length === 0}
                        >
                          <DeleteIcon style={{ width: 14, height: 14 }} />
                          <span>
                            {t("settings.deleteAll", {
                              defaultValue: "Eliminar todos los chats",
                            })}
                          </span>
                        </button>
                      )}
                    </section>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
