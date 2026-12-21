import { z } from "zod";
import type { AgentToolDefinition } from "../types";

export const getStreakStatusTool: AgentToolDefinition<Record<string, never>, unknown> = {
  name: "get_streak_status",
  description:
    "Returns the user's current streak, max streak, whether today is completed, and available streak protectors.",
  parameters: z.object({}),
  isReadOnly: true,
  execute: async (_params, context) => {
    const tz = context.userProfile?.timezone || "UTC";
    const { data, error } = await context.supabase.rpc("get_user_streak_data", {
      p_user_id: context.userId,
      p_timezone: tz,
    });

    if (error) {
      return { error: error.message };
    }

    const payload = (data ?? {}) as Record<string, unknown>;
    return {
      current_streak: payload.current_streak ?? 0,
      max_streak: payload.max_streak ?? 0,
      is_active_today: Boolean(payload.is_active_today),
      free_protectors_used: payload.free_protectors_used ?? 0,
      free_protectors_limit: payload.free_protectors_limit ?? 0,
      purchased_protectors: payload.purchased_protectors ?? 0,
      last_completion_date: payload.last_completion_date ?? null,
    };
  },
};

export const getRecentNotificationsTool: AgentToolDefinition<
  { limit?: number; only_unread?: boolean },
  unknown
> = {
  name: "get_recent_notifications",
  description:
    "Returns the user's recent notifications (invitations, announcements, updates) with read status.",
  parameters: z.object({
    limit: z.number().int().min(1).max(20).optional().default(10),
    only_unread: z.boolean().optional().default(false),
  }),
  isReadOnly: true,
  execute: async (params, context) => {
    const maxItems = params.limit ?? 10;
    const { data, error } = await context.supabase
      .from("user_notifications")
      .select(
        "notification_id, read, read_at, notifications(id, type, title, content, is_global, created_at)",
      )
      .eq("user_id", context.userId)
      .eq("deleted", false)
      .order("created_at", { ascending: false })
      .limit(maxItems);

    if (error) {
      return { error: error.message };
    }

    type NotificationSummary = {
      id: string;
      type: string;
      title: string;
      content: string;
      is_global: boolean;
      created_at: string;
    };

    const rows = (data ?? []) as unknown as Array<{
      notification_id: string;
      read: boolean;
      read_at: string | null;
      notifications: NotificationSummary | NotificationSummary[] | null;
    }>;

    const filtered = params.only_unread ? rows.filter((r) => !r.read) : rows;

    return {
      total: filtered.length,
      notifications: filtered.map((r) => {
        const notif = Array.isArray(r.notifications)
          ? r.notifications[0]
          : r.notifications;
        return {
          id: r.notification_id,
          read: r.read,
          type: notif?.type ?? "system",
          title: notif?.title ?? "",
          content: (notif?.content ?? "").slice(0, 180),
          created_at: notif?.created_at ?? null,
        };
      }),
    };
  },
};

export const getShopBalanceAndPacksTool: AgentToolDefinition<
  Record<string, never>,
  unknown
> = {
  name: "get_shop_balance_and_packs",
  description:
    "Returns the user's Alino Coins balance, AI credit usage, and active AI credit packs available to buy.",
  parameters: z.object({}),
  isReadOnly: true,
  execute: async (_params, context) => {
    const [privateRes, usageRes, packsRes] = await Promise.all([
      context.supabase
        .from("user_private")
        .select("alino_coins, extra_ai_credits")
        .eq("user_id", context.userId)
        .maybeSingle(),
      context.supabase.rpc("get_feature_usage", {
        p_feature_key: "ai_credits",
      }),
      context.supabase
        .from("ai_credit_packages")
        .select("id, code, name, credits_amount, bonus_amount, coins_price")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .limit(8),
    ]);

    return {
      alino_coins: privateRes.data?.alino_coins ?? 0,
      extra_ai_credits: privateRes.data?.extra_ai_credits ?? 0,
      ai_usage: usageRes.data ?? null,
      active_ai_credit_packs: packsRes.data ?? [],
    };
  },
};

export const userContextTools: AgentToolDefinition[] = [
  getStreakStatusTool,
  getRecentNotificationsTool,
  getShopBalanceAndPacksTool,
];
