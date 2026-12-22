"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import { UserAvatar } from "@/components/ui/UserAvatar/UserAvatar";
import { AIShadowEffect } from "@/components/ui/AIShadowEffect/AIShadowEffect";
import { MarkdownText } from "@/components/ui/MarkdownText";
import {
  SendIcon,
  LoadingIcon,
  Cross,
  DeleteIcon,
  IAStars,
  MenuIcon,
} from "@/components/ui/icons/icons";
import { QuickSuggestions } from "./QuickSuggestions";
import { ChatConfirmationCard } from "./ChatConfirmationCard";
import {
  ConversationsDrawer,
  type AssistantChatPreferences,
} from "./ConversationsDrawer";
import { ProactiveBubble } from "./ProactiveBubble";
import { syncFrontendAfterAIOperation } from "@/lib/ai/agent/syncFrontend";
import { useUserDataStore } from "@/store/useUserDataStore";
import { useSyncStore } from "@/store/useSyncStore";
import { useFloatingLayerStore } from "@/store/useFloatingLayerStore";
import { usePlatformInfoStore } from "@/store/usePlatformInfoStore";
import { hasAIFeatureAccess } from "@/lib/ai/permissions";
import { customToast } from "@/lib/toasts";
import styles from "./AIAssistantChat.module.css";

interface ToolExecutionInfo {
  toolName: string;
  params: Record<string, unknown>;
  result: unknown;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  toolCalls?: ToolExecutionInfo[];
  timestamp: string;
  rawCreatedAt?: string;
}

interface PendingConfirmation {
  id: string;
  toolName: string;
  params: Record<string, unknown>;
  description: string;
}

interface ApiMessageItem {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  tool_calls?: ToolExecutionInfo[] | null;
  created_at?: string;
}

const MAX_MESSAGE_LENGTH = 4000;
const CHAR_WARNING_THRESHOLD = 3500;
const CHAT_PREFS_STORAGE_KEY = "alino_ai_chat_prefs";
const DEFAULT_CHAT_PREFS: AssistantChatPreferences = {
  proactiveTips: true,
  enterToSend: true,
};

export const AIAssistantChat = () => {
  const { t } = useTranslation(["assistant"]);
  const router = useRouter();

  const user = useUserDataStore((state) => state.user);
  const isOnline = useSyncStore((state) => state.isOnline);
  const corner = useFloatingLayerStore((state) => state.corner);
  const isMobile = usePlatformInfoStore((state) => state.isMobile);
  const effectiveCorner = isMobile ? "bottom-right" : corner;
  const canAccess = hasAIFeatureAccess(user?.tier, "assistant_chat");

  const [isOpen, setIsOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation | null>(null);
  const [chatPrefs, setChatPrefs] =
    useState<AssistantChatPreferences>(DEFAULT_CHAT_PREFS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CHAT_PREFS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AssistantChatPreferences>;
      setChatPrefs({
        proactiveTips:
          typeof parsed.proactiveTips === "boolean"
            ? parsed.proactiveTips
            : true,
        enterToSend:
          typeof parsed.enterToSend === "boolean" ? parsed.enterToSend : true,
      });
    } catch {
      void 0;
    }
  }, []);

  const updateChatPreferences = useCallback(
    (patch: Partial<AssistantChatPreferences>) => {
      setChatPrefs((prev) => {
        const next = { ...prev, ...patch };
        try {
          window.localStorage.setItem(
            CHAT_PREFS_STORAGE_KEY,
            JSON.stringify(next),
          );
        } catch {
          void 0;
        }
        return next;
      });
    },
    [],
  );

  const isPrependingRef = useRef(false);
  const isSendingRef = useRef(false);
  const chatWindowRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (chatWindowRef.current?.contains(target)) return;
      if (triggerButtonRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest("[data-assistant-ignore-outside='true']")
      ) {
        return;
      }
      setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [isOpen]);

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    } else {
      setIsDrawerOpen(false);
    }
  }, [isOpen, scrollToBottom]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, 140);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 140 ? "auto" : "hidden";
  }, [inputValue, isOpen]);

  useEffect(() => {
    if (isPrependingRef.current) return;
    if (messages.length > 0) {
      scrollToBottom(true);
    }
  }, [messages, loading, scrollToBottom]);

  useEffect(() => {
    const handleCloseRequest = () => {
      setIsOpen(false);
    };
    window.addEventListener("alino-close-assistant-chat", handleCloseRequest);
    return () =>
      window.removeEventListener(
        "alino-close-assistant-chat",
        handleCloseRequest,
      );
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        if (isDrawerOpen) {
          setIsDrawerOpen(false);
        } else {
          setIsOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDrawerOpen]);

  const handleSelectConversation = async (id: string) => {
    if (id === conversationId) return;
    setConversationId(id);
    setLoadingConversation(true);
    setPendingConfirmation(null);

    try {
      const res = await fetch(
        `/api/ai/chat?conversationId=${encodeURIComponent(id)}&limit=20`,
      );
      if (!res.ok) return;

      const data = await res.json();
      if (Array.isArray(data.messages)) {
        const loaded: ChatMessage[] = (data.messages as ApiMessageItem[]).map(
          (m) => ({
            id: m.id || Math.random().toString(),
            role: m.role,
            content: m.content || "",
            toolCalls: m.tool_calls || undefined,
            timestamp: m.created_at
              ? new Date(m.created_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "",
            rawCreatedAt: m.created_at,
          }),
        );
        setMessages(loaded);
        setHasMoreMessages(Boolean(data.hasMore));
        setTimeout(() => scrollToBottom(false), 80);
      }
    } catch (err: unknown) {
      console.warn("[AIAssistantChat] Error loading conversation:", err);
    } finally {
      setLoadingConversation(false);
    }
  };

  const handleNewChat = () => {
    setConversationId(null);
    setMessages([]);
    setPendingConfirmation(null);
    setHasMoreMessages(false);
    setTimeout(() => inputRef.current?.focus(), 150);
  };

  const loadOlderMessages = async () => {
    if (
      !conversationId ||
      loadingOlder ||
      !hasMoreMessages ||
      messages.length === 0
    )
      return;
    const earliest = messages[0]?.rawCreatedAt;
    if (!earliest) return;

    setLoadingOlder(true);
    isPrependingRef.current = true;
    const container = messagesContainerRef.current;
    const previousScrollHeight = container?.scrollHeight || 0;
    const previousScrollTop = container?.scrollTop || 0;

    try {
      const res = await fetch(
        `/api/ai/chat?conversationId=${encodeURIComponent(conversationId)}&before=${encodeURIComponent(earliest)}&limit=20`,
      );
      if (!res.ok) return;

      const data = await res.json();
      const olderItems = (data.messages || []) as ApiMessageItem[];
      if (olderItems.length > 0) {
        const mappedOlder: ChatMessage[] = olderItems.map((m) => ({
          id: m.id || Math.random().toString(),
          role: m.role,
          content: m.content || "",
          toolCalls: m.tool_calls || undefined,
          timestamp: m.created_at
            ? new Date(m.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          rawCreatedAt: m.created_at,
        }));

        setMessages((prev) => [...mappedOlder, ...prev]);
        setHasMoreMessages(Boolean(data.hasMore));

        requestAnimationFrame(() => {
          if (container) {
            const newScrollHeight = container.scrollHeight;
            container.scrollTop =
              previousScrollTop + (newScrollHeight - previousScrollHeight);
          }
          isPrependingRef.current = false;
        });
      } else {
        setHasMoreMessages(false);
        isPrependingRef.current = false;
      }
    } catch (err: unknown) {
      console.warn("[AIAssistantChat] Error loading older messages:", err);
      isPrependingRef.current = false;
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleMessagesScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop } = e.currentTarget;
    if (scrollTop < 30 && hasMoreMessages && !loadingOlder && !loading) {
      loadOlderMessages();
    }
  };

  const resolveApiErrorMessage = useCallback(
    (data: { code?: unknown; error?: unknown } | null, fallbackKey: string) => {
      const code =
        typeof data?.code === "string"
          ? data.code
          : typeof data?.error === "string"
            ? data.error
            : null;
      if (code && /^[A-Z0-9_]+$/.test(code)) {
        return t(`errors.${code}`, { defaultValue: t(fallbackKey) });
      }
      if (typeof data?.error === "string" && data.error.trim()) {
        return data.error;
      }
      return t(fallbackKey);
    },
    [t],
  );

  const handleSendMessage = async (textToSend?: string) => {
    if (!isOnline) {
      customToast.warning(t("errors.OFFLINE"));
      return;
    }

    const rawText = (textToSend ?? inputValue).trim();
    if (!rawText || loading || isSendingRef.current) return;

    if (rawText.length > MAX_MESSAGE_LENGTH) {
      customToast.warning(t("errors.INVALID_INPUT"));
      return;
    }

    isSendingRef.current = true;
    const text = rawText;
    const tempUserId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const now = new Date();
    const userMsg: ChatMessage = {
      id: tempUserId,
      role: "user",
      content: text,
      timestamp: now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      rawCreatedAt: now.toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setLoading(true);

    try {
      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          conversationId,
          userTimezone: timezone,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(resolveApiErrorMessage(data, "sendError"));
      }

      if (data.conversationId) {
        setConversationId(data.conversationId);
      }

      if (data.requiresConfirmation) {
        setPendingConfirmation(data.requiresConfirmation);
      } else {
        setPendingConfirmation(null);
      }

      const assistantMsg: ChatMessage = {
        id: Math.random().toString(),
        role: "assistant",
        content: data.message || "",
        toolCalls:
          data.toolCallsExecuted?.length > 0
            ? data.toolCallsExecuted
            : undefined,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        rawCreatedAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (data.toolCallsExecuted && data.toolCallsExecuted.length > 0) {
        await syncFrontendAfterAIOperation(data.toolCallsExecuted);
        window.dispatchEvent(
          new CustomEvent("alino-assistant-mutated", {
            detail: data.toolCallsExecuted,
          }),
        );
        router.refresh();
      }
    } catch (err: unknown) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUserId));
      setInputValue((prev) => (prev.trim() ? prev : text));
      const msg = err instanceof Error ? err.message : t("sendError");
      customToast.error(msg);
    } finally {
      isSendingRef.current = false;
      setLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingConfirmation || loading || isSendingRef.current) return;
    if (!isOnline) {
      customToast.warning(t("errors.OFFLINE"));
      return;
    }

    isSendingRef.current = true;
    setLoading(true);
    const actionToConfirm = pendingConfirmation;
    setPendingConfirmation(null);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmedAction: {
            toolName: actionToConfirm.toolName,
            params: actionToConfirm.params,
          },
          conversationId,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(resolveApiErrorMessage(data, "actionError"));
      }

      const assistantMsg: ChatMessage = {
        id: Math.random().toString(),
        role: "assistant",
        content: data.message || t("actionSuccess"),
        toolCalls: data.toolCallsExecuted,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        rawCreatedAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      const executed =
        data.toolCallsExecuted && data.toolCallsExecuted.length > 0
          ? data.toolCallsExecuted
          : [
              {
                toolName: actionToConfirm.toolName,
                params: actionToConfirm.params,
              },
            ];
      await syncFrontendAfterAIOperation(executed);
      window.dispatchEvent(
        new CustomEvent("alino-assistant-mutated", {
          detail: executed,
        }),
      );
      router.refresh();
      customToast.success(t("actionSuccess"));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("actionError");
      customToast.error(msg);
    } finally {
      isSendingRef.current = false;
      setLoading(false);
    }
  };

  const handleCancelAction = async () => {
    const canceled = pendingConfirmation;
    setPendingConfirmation(null);

    if (canceled && conversationId) {
      try {
        await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId,
            canceledAction: {
              toolName: canceled.toolName,
              description: canceled.description,
            },
          }),
        });
      } catch (err: unknown) {
        console.error(
          "[AIAssistantChat] Failed to persist canceled action:",
          err,
        );
      }
    }

    setMessages((prev) => [
      ...prev,
      {
        id: Math.random().toString(),
        role: "assistant",
        content: t("actionCancelled"),
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);
  };

  const handleClearHistory = async () => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    try {
      await fetch(
        `/api/ai/chat?conversationId=${encodeURIComponent(conversationId)}`,
        { method: "DELETE" },
      );

      setMessages([]);
      setPendingConfirmation(null);
      setHasMoreMessages(false);
      customToast.success(t("historyCleared"));
    } catch {
      setMessages([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (chatPrefs.enterToSend) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
      return;
    }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!canAccess) {
    return null;
  }

  return (
    <motion.div
      layout="position"
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className={styles.assistantAnchor}
    >
      {chatPrefs.proactiveTips && (
        <ProactiveBubble
          onOpenChat={() => setIsOpen(true)}
          isChatOpen={isOpen}
          side={effectiveCorner === "bottom-left" ? "right" : "left"}
        />
      )}

      <motion.button
        ref={triggerButtonRef}
        className={styles.floatingTrigger}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t("triggerLabel")}
        title={t("triggerLabel")}
        whileTap={{ scale: 0.92 }}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 350, damping: 28 }}
      >
        <UserAvatar
          avatarUrl="blobatar:alinito"
          username="alino-assistant"
          size={46}
          animate="always"
        />
        <span className={styles.betaBadge}>
          {t("beta", { defaultValue: "BETA" })}
        </span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={chatWindowRef}
            className={`${styles.chatWindow} ${
              effectiveCorner === "bottom-left"
                ? styles.chatWindowLeft
                : styles.chatWindowRight
            }`}
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
          >
            <AIShadowEffect
              visible={loading}
              borderRadius="20px"
              className={styles.shadowLayer}
            />

            <ConversationsDrawer
              isOpen={isDrawerOpen}
              onClose={() => setIsDrawerOpen(false)}
              currentConversationId={conversationId}
              onSelectConversation={handleSelectConversation}
              onNewChat={handleNewChat}
              onClearCurrentChat={handleClearHistory}
              preferences={chatPrefs}
              onUpdatePreferences={updateChatPreferences}
            />

            <header className={styles.chatHeader}>
              <div className={styles.headerLeft}>
                <button
                  className={styles.headerBtn}
                  onClick={() => setIsDrawerOpen(true)}
                  title={t("conversationsTitle")}
                  aria-label={t("conversationsTitle")}
                  type="button"
                >
                  <MenuIcon
                    style={{
                      width: 17,
                      height: 17,
                      stroke: "currentColor",
                      strokeWidth: 2,
                    }}
                  />
                </button>
                <div className={styles.headerIdentity}>
                  <UserAvatar
                    avatarUrl="blobatar:alinito"
                    username="alino-assistant"
                    size={30}
                    animate="always"
                  />
                  <div className={styles.headerTitleWrapper}>
                    <span className={styles.headerTitle}>{t("title")}</span>
                    <span className={styles.headerSubtitle}>
                      {loading ? t("thinking") : t("subtitle")}
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.headerActions}>
                {messages.length > 0 && (
                  <button
                    className={styles.headerBtn}
                    onClick={handleClearHistory}
                    title={t("clearHistory")}
                    aria-label={t("clearHistory")}
                    type="button"
                  >
                    <DeleteIcon style={{ width: 15, height: 15 }} />
                  </button>
                )}
                <button
                  className={styles.headerBtn}
                  onClick={() => setIsOpen(false)}
                  title={t("close")}
                  aria-label={t("close")}
                  type="button"
                >
                  <Cross style={{ width: 14, height: 14 }} />
                </button>
              </div>
            </header>

            <div
              className={styles.messagesContainer}
              ref={messagesContainerRef}
              onScroll={handleMessagesScroll}
            >
              {hasMoreMessages && (
                <button
                  className={styles.loadOlderBtn}
                  onClick={loadOlderMessages}
                  disabled={loadingOlder}
                  type="button"
                >
                  {loadingOlder ? (
                    <LoadingIcon
                      style={{ width: 12, height: 12 }}
                      className={styles.spinAnimation}
                    />
                  ) : null}
                  <span>{t("loadOlderMessages")}</span>
                </button>
              )}

              {messages.length === 0 ? (
                <div
                  className={`${styles.messageRow} ${styles.messageRowAssistant}`}
                >
                  <div className={styles.bubbleAssistant}>
                    <p>
                      <strong>{t("welcomeTitle")}</strong>
                    </p>
                    <p>{t("welcomeDesc")}</p>
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`${styles.messageRow} ${
                      m.role === "user"
                        ? styles.messageRowUser
                        : styles.messageRowAssistant
                    }`}
                  >
                    <div
                      className={
                        m.role === "user"
                          ? styles.bubbleUser
                          : styles.bubbleAssistant
                      }
                    >
                      {m.role === "assistant" ? (
                        <MarkdownText content={m.content} />
                      ) : (
                        <span>{m.content}</span>
                      )}
                    </div>
                    {m.timestamp && (
                      <span className={styles.messageTimestamp}>
                        {m.timestamp}
                      </span>
                    )}
                  </div>
                ))
              )}

              {pendingConfirmation && (
                <ChatConfirmationCard
                  actionDescription={pendingConfirmation.description}
                  onConfirm={handleConfirmAction}
                  onCancel={handleCancelAction}
                />
              )}

              {loading && (
                <div
                  className={`${styles.messageRow} ${styles.messageRowAssistant}`}
                >
                  <div className={styles.loadingBubble}>
                    <span>{t("thinking")}</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <footer className={styles.chatFooter}>
              {!isOnline && (
                <div className={styles.offlineBanner}>{t("offlineBanner")}</div>
              )}
              <QuickSuggestions
                onSelect={(prompt) => handleSendMessage(prompt)}
                disabled={loading || loadingConversation || !isOnline}
              />
              <div
                className={`${styles.inputWrapper}${!isOnline ? " " + styles.inputWrapperDisabled : ""}`}
              >
                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    isOnline ? t("inputPlaceholder") : t("offlinePlaceholder")
                  }
                  className={styles.chatInput}
                  rows={1}
                  maxLength={MAX_MESSAGE_LENGTH}
                  disabled={loading || loadingConversation || !isOnline}
                />
                {inputValue.length >= CHAR_WARNING_THRESHOLD && (
                  <span
                    className={`${styles.charCounter}${inputValue.length >= MAX_MESSAGE_LENGTH ? " " + styles.charCounterLimit : ""}`}
                  >
                    {inputValue.length}/{MAX_MESSAGE_LENGTH}
                  </span>
                )}
                <button
                  className={styles.sendButton}
                  onClick={() => handleSendMessage()}
                  disabled={
                    loading ||
                    loadingConversation ||
                    !isOnline ||
                    !inputValue.trim()
                  }
                  type="button"
                  aria-label={t("send")}
                  title={t("send")}
                >
                  <SendIcon style={{ width: 15, height: 15 }} />
                </button>
              </div>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
