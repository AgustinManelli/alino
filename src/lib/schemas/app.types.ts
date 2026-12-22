import type { Database, Json } from "./database.types";

export type MembershipRow =
  Database["public"]["Tables"]["list_memberships"]["Row"];
export type ListsRow = Database["public"]["Tables"]["lists"]["Row"];

export type TaskCountPayload = [{ count: number }];

export type MembershipCountPayload = [{ count: number }];

export type ListsType = MembershipRow & {
  pinned_at?: string | null;
  list: ListsRow & { tasks?: TaskCountPayload };
};

export type TaskRow = Database["public"]["Tables"]["tasks"]["Row"];
export type UserProfile = Pick<
  Database["public"]["Tables"]["users"]["Row"],
  | "user_id"
  | "display_name"
  | "username"
  | "avatar_url"
  | "level"
  | "equipped_frame_id"
  | "equipped_overlay_id"
>;
export type TaskType = Omit<TaskRow, "created_by"> & {
  created_by: UserProfile | null;
};

type MembershipInfo = Pick<MembershipRow, "role" | "shared_since">;
export type UserWithMembershipRole = UserProfile & MembershipInfo;

export type UserPrivatePreferences = {
  extra_ai_credits: number;
  onboarding_completed: boolean;
  initial_guide_show: boolean;
  preferences: Json | null;
  country_code: string | null;
  dashboard_layout: Json | null;
  active_widgets: Json | null;
};

export type UserType = Database["public"]["Tables"]["users"]["Row"] & {
  alino_coins: number;
  xp: number;
  tier: Database["public"]["Enums"]["subscription_tier"];
  user_private: UserPrivatePreferences | null;
  subscriptions?: Database["public"]["Tables"]["subscriptions"]["Row"][];
};

export type InvitationRow =
  Database["public"]["Tables"]["list_invitations"]["Row"];

export type FolderType = Database["public"]["Tables"]["list_folders"]["Row"] & {
  pinned_at?: string | null;
  memberships?: MembershipCountPayload;
  max_rank?: string | null;
};

export type AppUpdatesType = Database["public"]["Tables"]["app_updates"]["Row"];

export type UserWidgetRow = Database["public"]["Tables"]["user_widgets"]["Row"];

export type EmbeddedWidgetConfig = {
  url?: string;
  allowFullscreen?: boolean;
};

export type DashboardData = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  upcoming_tasks: TaskType[];
  due_today_tasks: TaskType[];
};

export type StatsData = {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
};

export type AchievementCategory =
  | "productivity"
  | "streaks"
  | "organization"
  | "special";

export interface AchievementItem {
  id: string;
  code: string;
  title: string;
  description: string;
  category: AchievementCategory;
  target_value: number;
  metric_type: string;
  reward_coins: number;
  reward_xp: number;
  cosmetic_reward_id: string | null;
  sort_order: number;
  current_progress: number;
  is_completed: boolean;
  is_claimed: boolean;
  completed_at: string | null;
  claimed_at: string | null;
}

export interface LevelRewardCosmetic {
  id: string;
  code: string;
  name: string;
  description: string;
  type: CosmeticType;
  rarity: CosmeticRarity;
}

export interface LevelItem {
  level: number;
  title: string;
  description: string;
  min_xp: number;
  max_xp: number;
  badge_color: string;
  accent_color: string;
  icon_name: string;
  reward_coins: number;
  reward_cosmetics: LevelRewardCosmetic[];
}

export interface AchievementsOverview {
  total_count: number;
  completed_count: number;
  claimed_count: number;
  completion_percentage: number;
  xp: number;
  level: number;
  achievements: AchievementItem[];
  levels?: LevelItem[];
}

export type CosmeticType =
  | "frame"
  | "overlay"
  | "badge"
  | "effect"
  | "banner"
  | "banner_effect";
export type CosmeticRarity = "common" | "rare" | "epic" | "legendary";
export type LocalizedText = Record<string, string>;
export type CosmeticSlot =
  | "avatar_frame"
  | "avatar_overlay"
  | "profile_badge"
  | "profile_banner"
  | "banner_effect"
  | "avatar_effect";
export type CosmeticStatus =
  | "draft"
  | "published"
  | "coming_soon"
  | "paused"
  | "retired";

export interface CosmeticAssetManifest {
  [assetKey: string]: CosmeticAsset;
}

export interface CosmeticAssetSource {
  src: string;
  type?: "image" | "svg" | "video" | "webp" | "apng" | "gif";
  width?: number;
  height?: number;
  alt?: string;
  version?: string;
  integrity?: string;
}

export interface CosmeticAsset {
  src: string;
  type?: "image" | "svg" | "video" | "webp" | "apng" | "gif";
  width?: number;
  height?: number;
  alt?: string;
  version?: string;
  integrity?: string;
  variants?: {
    animated?: CosmeticAssetSource[];
    static?: CosmeticAssetSource;
    reduced_motion?: CosmeticAssetSource;
  };
  loop?: boolean;
  duration_ms?: number;
  loading?: "eager" | "lazy";
}

export interface CosmeticVisualManifest {
  layers?: Array<{
    asset_key: string;
    z_index?: number;
    opacity?: number;
    transform?: {
      x?: string;
      y?: string;
      scale?: number;
      rotate?: number;
    };
  }>;
  motion?: {
    reduced_motion_asset?: string;
  };
  responsive?: {
    min_size?: number;
    max_size?: number;
  };
}

export interface CosmeticItem {
  id: string;
  code: string;
  name: string | LocalizedText;
  description: string | LocalizedText;
  localized_name?: LocalizedText | null;
  localized_description?: LocalizedText | null;
  type: CosmeticType;
  min_level: number;
  coins_price: number;
  is_for_sale: boolean;
  rarity: CosmeticRarity;
  sort_order: number;
  is_active: boolean;
  slot?: CosmeticSlot | null;
  status?: CosmeticStatus;
  visual_manifest?: CosmeticVisualManifest;
  asset_manifest?: CosmeticAssetManifest;
  is_unlocked?: boolean;
  is_equipped?: boolean;
  tier_required?: "free" | "student" | "pro" | "ultra" | null;
}

export interface UserCosmeticsOverview {
  equipped_frame_id: string | null;
  equipped_overlay_id: string | null;
  loadout?: Partial<Record<CosmeticSlot, string | null>>;
  catalog?: CosmeticItem[];
  cosmetics: CosmeticItem[];
}

export interface ClaimRewardResult {
  success: boolean;
  coins_reward: number;
  xp_reward: number;
  new_coins: number;
  new_xp: number;
  old_level: number;
  new_level: number;
  leveled_up: boolean;
  unlocked_cosmetics: Array<{
    id: string;
    name: string;
    type: CosmeticType;
  }>;
  error?: string;
}

export interface AICreditPack {
  id: string;
  code: string;
  name: string | Record<string, string>;
  credits_amount: number;
  bonus_amount?: number;
  coins_price: number;
  tag: string | Record<string, string> | null;
  sort_order: number;
  is_available: boolean;
  is_active: boolean;
}
