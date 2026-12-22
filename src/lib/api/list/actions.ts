"use server";

import * as React from "react";
const cache = (React as any).cache || (<T extends (...args: any[]) => any>(fn: T): T => fn);
import { createClient as createClientServer } from "@/utils/supabase/server";
import { SupabaseClient, User } from "@supabase/supabase-js";
import { z } from "zod";
import { FolderType, ListsType, MembershipCountPayload, TaskCountPayload, UserWithMembershipRole, TaskType } from "@/lib/schemas/app.types";
import {
  insertListSchema,
  insertFolderSchema,
  updateListSchema,
  updateFolderSchema,
} from "@/lib/schemas/list/validation";

const AUTH_ERROR_MESSAGE = "User is not logged in or authentication failed";
const UNKNOWN_ERROR_MESSAGE = "An unknown error occurred.";

interface AuthClient {
  supabase: SupabaseClient;
  user: User;
}

const getAuthenticatedSupabaseClient = cache(async (): Promise<AuthClient> => {
  const supabase = createClientServer();
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getUser();

  if (sessionError || !sessionData.user) {
    throw new Error(AUTH_ERROR_MESSAGE);
  } else {
    return { supabase, user: sessionData.user };
  }
});

interface SidebarListPayload {
  folder: string | null;
  index: number;
  list_id: string;
  pinned: boolean;
  rank: string | null;
  role: string;
  shared_by: string | null;
  shared_since: string;
  updated_at: string | null;
  user_id: string;
  list: {
    list_id: string;
    list_name: string;
    color: string;
    icon: string | null;
    owner_id: string;
    is_shared: boolean;
    non_owner_count?: number;
    created_at?: string;
    updated_at?: string | null;
    description?: string | null;
    tasks?: TaskCountPayload;
  };
}

interface SidebarFolderPayload {
  folder_id: string;
  folder_name: string;
  folder_color: string | null;
  folder_description: string | null;
  user_id: string;
  updated_at: string | null;
  created_at: string;
  index: number;
  pinned?: boolean;
  rank: string | null;
  memberships: MembershipCountPayload;
  max_rank: string | null;
}

interface SidebarRpcRow {
  item_id: string;
  item_type: "folder" | "list";
  item_rank: string | null;
  payload: SidebarListPayload | SidebarFolderPayload;
}

async function attachUncompletedTaskCounts(
  supabase: any,
  lists: ListsType[]
): Promise<ListsType[]> {
  if (!lists || lists.length === 0) return lists;
  const listIds = lists.map((l) => l.list_id).filter(Boolean);
  if (listIds.length === 0) return lists;

  const { data: tasksData } = await supabase
    .from("tasks")
    .select("list_id")
    .in("list_id", listIds)
    .or("completed.is.null,completed.eq.false");

  const counts: Record<string, number> = {};
  for (const id of listIds) counts[id] = 0;
  if (tasksData) {
    for (const t of tasksData) {
      counts[t.list_id] = (counts[t.list_id] || 0) + 1;
    }
  }

  return lists.map((l) => ({
    ...l,
    list: {
      ...l.list,
      tasks: [{ count: counts[l.list_id] ?? 0 }],
    },
  }));
}

export async function getSingleListsAsMembership(list_id: string) {
  try {
    const { supabase, user } = await getAuthenticatedSupabaseClient();

    const { data: membershipData, error: membershipError } = await supabase
      .from("list_memberships")
      .select(`*, list: lists (*, tasks(count))`)
      .eq("user_id", user.id)
      .eq("list_id", list_id)
      .single();

    if (membershipError) {
      throw new Error("No se pudo obtener la lista.");
    }

    const [listWithCount] = await attachUncompletedTaskCounts(supabase, [
      membershipData as ListsType,
    ]);

    return { data: listWithCount };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
}

export async function getSingleLists(list_id: string) {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data: listData, error: listsError } = await supabase
      .from("lists")
      .select("*")
      .eq("list_id", list_id)
      .single();

    if (listsError) {
      throw new Error(
        "No se pudo obtener la lista. Intentalo nuevamente o contacta con soporte."
      );
    }

    if (!listData) {
      return { data: null };
    }

    return { data: listData };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
}

export async function getLists(): Promise<{
  data?: {
    lists: ListsType[];
    tasks: TaskType[];
    folders: FolderType[];
    hasMoreRoot: boolean;
  };
  error?: string;
}> {
  try {
    const { supabase, user } = await getAuthenticatedSupabaseClient();

    const { data: rpcData, error: rpcError } = await (supabase.rpc as any)(
      "get_user_workspace_data",
      {
        p_user_id: user.id,
      }
    );

    if (!rpcError && rpcData) {
      const payload = rpcData as {
        folders?: FolderType[];
        lists?: ListsType[];
        tasks?: TaskType[];
      };
      return {
        data: {
          lists: (payload.lists as ListsType[]) ?? [],
          folders: (payload.folders as FolderType[]) ?? [],
          tasks: (payload.tasks as TaskType[]) ?? [],
          hasMoreRoot: false,
        },
      };
    }

    if (rpcError) {
      console.warn(
        "[getLists] RPC get_user_workspace_data no disponible o falló, usando fallback:",
        rpcError.message
      );
    }

    const [membershipsResult, foldersResult] = await Promise.all([
      supabase
        .from("list_memberships")
        .select(`*, list: lists (*, tasks(count))`)
        .eq("user_id", user.id)
        .order("rank", { ascending: true, nullsFirst: false }),
      supabase
        .from("list_folders")
        .select(`*`)
        .eq("user_id", user.id)
        .order("rank", { ascending: true, nullsFirst: false }),
    ]);

    if (membershipsResult.error) {
      throw new Error("No se pudieron obtener las listas.");
    }
    if (foldersResult.error) {
      throw new Error("No se pudieron obtener las carpetas.");
    }

    const rawLists = (membershipsResult.data as ListsType[]) ?? [];
    const listsWithCounts = await attachUncompletedTaskCounts(
      supabase,
      rawLists
    );

    const folderListCounts: Record<string, number> = {};
    for (const l of listsWithCounts) {
      if (l.folder) {
        folderListCounts[l.folder] = (folderListCounts[l.folder] || 0) + 1;
      }
    }

    const rawFolders = (foldersResult.data ?? []) as any[];
    const folders: FolderType[] = rawFolders.map((f) => ({
      folder_id: f.folder_id,
      folder_name: f.folder_name,
      folder_color: f.folder_color,
      folder_description: f.folder_description,
      user_id: f.user_id,
      updated_at: f.updated_at,
      created_at: f.created_at,
      index: f.index,
      pinned: f.pinned ?? false,
      rank: f.rank,
      memberships: [{ count: folderListCounts[f.folder_id] ?? 0 }],
    }));

    return {
      data: {
        lists: listsWithCounts,
        tasks: [],
        folders,
        hasMoreRoot: false,
      },
    };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
}


export async function getNextRankForUser(): Promise<{ rank?: string; error?: string }> {
  try {
    const { supabase, user } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("calculate_new_rank", {
      owner_id_param: user.id,
    });

    if (error) {
      throw new Error("No se pudo calcular el rank.");
    }

    return { rank: data as string };
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
}

export const getPaginatedLists = async (
  folderId: string | null = null,
  page: number = 0,
  limit: number = 10
): Promise<{ data?: (ListsType | FolderType)[]; error?: string }> => {
  try {
    const { supabase, user } = await getAuthenticatedSupabaseClient();

    const from = page * limit;

    if (folderId) {
      const { data: qData, error } = await supabase
        .from("list_memberships")
        .select(`*, list: lists (*, tasks(count))`)
        .eq("user_id", user.id)
        .eq("folder", folderId)
        .order("rank", { ascending: true, nullsFirst: false })
        .order("list_id", { ascending: true })
        .range(from, from + limit - 1);

      if (error) throw new Error("No se pudieron cargar las listas.");
      const listsWithCounts = await attachUncompletedTaskCounts(
        supabase,
        (qData as ListsType[]) ?? []
      );
      return { data: listsWithCounts };
    } else {
      const { data: mixData, error } = await supabase.rpc(
        "get_paginated_sidebar",
        {
          p_user_id: user.id,
          p_page_limit: limit,
          p_offset: from,
        }
      );

      if (error) throw new Error("No se pudo cargar la barra lateral.");

      const rows = (mixData ?? []) as SidebarRpcRow[];
      const items: (ListsType | FolderType)[] = rows.map((item) => {
        if (item.item_type === "folder") {
          const p = item.payload as SidebarFolderPayload;
          const folder: FolderType = {
            folder_id: p.folder_id,
            folder_name: p.folder_name,
            folder_color: p.folder_color,
            folder_description: p.folder_description,
            user_id: p.user_id,
            updated_at: p.updated_at,
            created_at: p.created_at,
            index: p.index,
            pinned: p.pinned ?? false,
            rank: p.rank,
            memberships: p.memberships ?? [{ count: 0 }],
          };
          return Object.assign(folder, { _item_type: "folder" as const });
        } else {
          return Object.assign(item.payload as ListsType, {
            _item_type: "list" as const,
          });
        }
      });

      const listItems = items.filter(
        (i): i is ListsType => (i as any)._item_type === "list"
      );
      const listsWithCounts = await attachUncompletedTaskCounts(
        supabase,
        listItems
      );
      const listCountsMap = new Map(listsWithCounts.map((l) => [l.list_id, l]));

      const finalItems = items.map((i) => {
        if ((i as any)._item_type === "list") {
          return listCountsMap.get((i as ListsType).list_id) ?? i;
        }
        return i;
      });

      return { data: finalItems };
    }
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

const MoveRankSchema = z.string().trim().min(1).max(128);
const NullableUuidSchema = z.string().uuid().nullable();

export const updateIndexList = async (
  list_id: string,
  folder_id: string | null,
  rank: string
) => {
  try {
    const listIdValidation = z.string().uuid().safeParse(list_id);
    const folderIdValidation = NullableUuidSchema.safeParse(folder_id);
    const rankValidation = MoveRankSchema.safeParse(rank);

    if (
      !listIdValidation.success ||
      !folderIdValidation.success ||
      !rankValidation.success
    ) {
      return { error: "INVALID_ARGUMENT" };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("move_sidebar_item", {
      p_kind: "list",
      p_id: listIdValidation.data,
      p_target_folder_id: folderIdValidation.data,
      p_new_rank: rankValidation.data,
    });

    if (error) {
      return { error: "MOVE_LIST_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "MOVE_LIST_FAILED" };
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const updateIndexFolder = async (folder_id: string, rank: string) => {
  try {
    const folderIdValidation = z.string().uuid().safeParse(folder_id);
    const rankValidation = MoveRankSchema.safeParse(rank);

    if (!folderIdValidation.success || !rankValidation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("move_sidebar_item", {
      p_kind: "folder",
      p_id: folderIdValidation.data,
      p_target_folder_id: null,
      p_new_rank: rankValidation.data,
    });

    if (error) {
      return { error: "MOVE_FOLDER_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "MOVE_FOLDER_FAILED" };
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const insertList = async (
  list_id: string,
  list_name: string,
  color: string | null,
  icon: string | null,
  rank: string,
  index: number,
  folder?: string | null
) => {
  try {
    const validation = insertListSchema.safeParse({
      list_id,
      list_name,
      color,
      icon,
      rank,
      index,
    });

    if (!validation.success) {
      return { error: validation.error.errors[0].message };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const baseParams: Record<string, unknown> = {
      p_list_id: validation.data.list_id,
      p_list_name: validation.data.list_name,
      p_color: validation.data.color ?? "#87189d",
      p_icon: validation.data.icon ?? null,
      p_rank: validation.data.rank,
      p_index: validation.data.index,
    };

    let rpcError: any = null;
    let rpcData: any = null;

    const resWithFolder = await (supabase.rpc as any)(
      "create_list_and_owner_membership",
      {
        ...baseParams,
        p_folder: folder ?? null,
      }
    );

    if (!resWithFolder.error) {
      rpcData = resWithFolder.data;
    } else {
      rpcError = resWithFolder.error;

      const resWithoutFolder = await (supabase.rpc as any)(
        "create_list_and_owner_membership",
        baseParams
      );

      if (!resWithoutFolder.error) {
        rpcData = resWithoutFolder.data;
        rpcError = null;
      } else {
        rpcError = resWithoutFolder.error;

        const atomicRes = await (supabase.rpc as any)(
          "create_list_with_tasks_atomic",
          {
            p_list_id: validation.data.list_id,
            p_list_name: validation.data.list_name,
            p_color: validation.data.color ?? "#87189d",
            p_icon: validation.data.icon ?? null,
            p_rank: validation.data.rank,
            p_index: validation.data.index,
            p_tasks: [],
            p_cost: 0,
            p_folder: folder ?? null,
          }
        );

        if (!atomicRes.error) {
          rpcData = atomicRes.data;
          rpcError = null;
        } else {
          rpcError = atomicRes.error;
          console.error(
            "[insertList] Fallback create_list_with_tasks_atomic falló:",
            atomicRes.error
          );
        }
      }
    }

    if (rpcError) {
      console.error("[insertList] Error en RPC:", rpcError);
      throw new Error(
        rpcError.message ||
        "No se pudo insertar la lista. Intentalo nuevamente o contacta con soporte."
      );
    }

    if (folder) {
      await supabase
        .from("list_memberships")
        .update({ folder })
        .eq("list_id", validation.data.list_id);
    }

    return { data: rpcData ?? null };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const updatePinnedFolder = async (
  folder_id: string,
  pinned: boolean,
  rank?: string | null
) => {
  try {
    const idValidation = z.string().uuid().safeParse(folder_id);
    if (!idValidation.success) {
      return { error: "INVALID_ARGUMENT" };
    }
    if (rank !== undefined && rank !== null) {
      const rankValidation = MoveRankSchema.safeParse(rank);
      if (!rankValidation.success) {
        return { error: "INVALID_ARGUMENT" };
      }
    }

    const { supabase } = await getAuthenticatedSupabaseClient();
    const { data, error } = await supabase.rpc("toggle_sidebar_item_pin", {
      p_kind: "folder",
      p_id: idValidation.data,
      p_pinned: pinned,
      p_new_rank: rank ?? null,
    });

    if (error) {
      return { error: "PIN_FOLDER_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "PIN_FOLDER_FAILED" };
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const duplicateList = async (
  source_list_id: string,
  new_list_id: string,
  rank: string,
  index: number,
  new_name?: string
) => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();
    const rpcParams: {
      p_source_list_id: string;
      p_new_list_id: string;
      p_rank: string;
      p_index: number;
      p_new_name?: string;
    } = {
      p_source_list_id: source_list_id,
      p_new_list_id: new_list_id,
      p_rank: rank,
      p_index: index,
    };

    if (new_name) {
      rpcParams.p_new_name = new_name;
    }

    const { data, error } = await supabase.rpc("duplicate_list", rpcParams);

    if (error) {
      throw new Error(error.message || "No se pudo duplicar la lista.");
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const insertFolder = async (
  folder_id: string,
  folder_name: string,
  folder_color: string | null,
  index: number,
  rank: string
) => {
  try {
    const validation = insertFolderSchema.safeParse({
      folder_id,
      folder_name,
      folder_color,
      index,
      rank,
    });

    if (!validation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("create_folder", {
      p_folder_id: validation.data.folder_id,
      p_folder_name: validation.data.folder_name,
      p_folder_color: validation.data.folder_color ?? "#87189d",
      p_index: validation.data.index,
      p_rank: validation.data.rank,
    });

    if (error) {
      return { error: "CREATE_FOLDER_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "CREATE_FOLDER_FAILED" };
    }

    return { data: data ?? null };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const deleteList = async (list_id: string) => {
  try {
    const idValidation = z.string().uuid().safeParse(list_id);
    if (!idValidation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("delete_list", {
      p_list_id: idValidation.data,
    });

    if (error) {
      return { error: "DELETE_LIST_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "DELETE_LIST_FAILED" };
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const deleteFolder = async (folder_id: string) => {
  try {
    const idValidation = z.string().uuid().safeParse(folder_id);
    if (!idValidation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("delete_folder_keep_lists", {
      p_folder_id: idValidation.data,
    });

    if (error) {
      return { error: "DELETE_FOLDER_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "DELETE_FOLDER_FAILED" };
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const deleteFolderWithContents = async (
  folder_id: string,
  list_ids_in_folder: string[]
): Promise<{ list_ids?: string[]; error?: string }> => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();

    const { error } = await supabase.rpc("delete_folder_with_lists", {
      p_folder_id: folder_id,
    });

    if (error) {
      const errorMsg = error.message || "";
      if (error.code === "UNATH" || errorMsg.includes("no autorizado")) {
        return { error: "Acceso no autorizado." };
      }
      if (error.code === "FRBDN" || errorMsg.includes("permiso")) {
        return { error: "No tienes permiso para eliminar esta carpeta." };
      }
      throw new Error(
        "No se pudo eliminar la carpeta y su contenido. Intentalo nuevamente o contacta con soporte."
      );
    }

    return { list_ids: list_ids_in_folder };
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};



export const leaveList = async (list_id: string) => {
  try {
    const idValidation = z.string().uuid().safeParse(list_id);
    if (!idValidation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("leave_list", {
      p_list_id: idValidation.data,
    });

    if (error) {
      return { error: "LEAVE_LIST_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "LEAVE_LIST_FAILED" };
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const updateDataList = async (
  list_id: string,
  list_name: string,
  color: string,
  icon: string | null
) => {
  try {
    const validation = updateListSchema.safeParse({
      list_id,
      list_name,
      color,
      icon,
    });

    if (!validation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("update_list_details", {
      p_list_id: validation.data.list_id,
      p_list_name: validation.data.list_name,
      p_color: validation.data.color ?? "#87189d",
      p_icon: validation.data.icon ?? null,
    });

    if (error) {
      return { error: "UPDATE_LIST_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "UPDATE_LIST_FAILED" };
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const updateDataFolder = async (
  folder_id: string,
  folder_name: string,
  folder_color: string | null
) => {
  try {
    const validation = updateFolderSchema.safeParse({
      folder_id,
      folder_name,
      folder_color,
    });

    if (!validation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("update_folder_details", {
      p_folder_id: validation.data.folder_id,
      p_folder_name: validation.data.folder_name,
      p_folder_color: validation.data.folder_color ?? null,
    });

    if (error) {
      return { error: "UPDATE_FOLDER_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "UPDATE_FOLDER_FAILED" };
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const updatePinnedList = async (
  list_id: string,
  pinned: boolean,
  _index: number | null,
  rank?: string
) => {
  try {
    const listIdValidation = z.string().uuid().safeParse(list_id);
    if (!listIdValidation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    if (rank !== undefined) {
      const rankValidation = MoveRankSchema.safeParse(rank);
      if (!rankValidation.success) {
        return { error: "INVALID_ARGUMENT" };
      }
    }

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("toggle_sidebar_item_pin", {
      p_kind: "list",
      p_id: listIdValidation.data,
      p_pinned: pinned,
      p_new_rank: rank ?? null,
    });

    if (error) {
      return { error: "PIN_LIST_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "PIN_LIST_FAILED" };
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return { error: "INVALID_ARGUMENT" };
    }

    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const deleteAllLists = async () => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("delete_all_owned_lists");

    if (error) {
      return { error: "DELETE_ALL_LISTS_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "DELETE_ALL_LISTS_FAILED" };
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }

    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const getUsersMembersList = async (
  list_id: string
): Promise<{ data?: UserWithMembershipRole[]; error?: string }> => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("get_list_members_users", {
      p_list_id: list_id,
    });

    if (error) {
      throw new Error(
        `No se pudo obtener los miembros de la lista. Intentalo nuevamente o contacta con soporte. ${error.message}`
      );
    }

    return { data: data as UserWithMembershipRole[] };
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const createListInvitation = async (
  list_id: string,
  invited_user_username: string
) => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc(
      "create_list_invitation_by_username",
      {
        p_list_id: list_id,
        p_invited_username: invited_user_username,
      }
    );

    if (error) {
      const errorMsg = error.message || "";
      if (errorMsg.includes("Acceso no autorizado") || error.code === "UNATH") {
        return {
          error:
            "Acceso no autorizado. Inténtalo nuevamente o contacta con soporte.",
        };
      }
      if (
        errorMsg.includes("usuario no fue encontrado") ||
        error.code === "USRNF"
      ) {
        return { error: "El usuario ingresado no fue encontrado." };
      }
      if (
        errorMsg.includes("No tenés permiso") ||
        error.code === "FRBDN"
      ) {
        return {
          error: "No tienes permisos para invitar usuarios a esta lista.",
        };
      }
      if (
        errorMsg.includes("No puedes invitarte a ti mismo") ||
        error.code === "SLFIV"
      ) {
        return { error: "No puedes invitarte a ti mismo." };
      }
      if (errorMsg.includes("ya es miembro") || error.code === "ALRDM") {
        return { error: "El usuario ya es miembro de la lista." };
      }
      if (
        errorMsg.includes("invitación pendiente") ||
        error.code === "INVPD"
      ) {
        return {
          error: "Ya existe una invitación pendiente para este usuario.",
        };
      }
      if (errorMsg.includes("lista no existe") || error.code === "LSTNF") {
        return { error: "La lista no existe o hubo un error inesperado." };
      }
      if (
        errorMsg.includes("no acepta invitaciones") ||
        error.code === "NOINV"
      ) {
        return {
          error: "Este usuario no acepta invitaciones a listas compartidas.",
        };
      }
      return {
        error: "Ocurrió un error inesperado. Por favor, intenta de nuevo.",
      };
    }

    return { data };
  } catch (error: unknown) {
    if (error instanceof Error) {
      return { error: error.message };
    }
    return {
      error: "Ocurrió un error inesperado. Por favor, intenta de nuevo.",
    };
  }
};

export type PendingInvitation = {
  invitation_id: string;
  invited_user_id: string;
  inviter_user_id: string;
  inviter_display_name: string;
  inviter_username: string;
  inviter_avatar_url: string | null;
  list_id: string;
  list_name: string;
  status: string;
  created_at: string;
  expires_at: string | null;
  invited_username: string;
  invited_display_name: string;
  invited_avatar_url: string | null;
};

export const getListPendingInvitations = async (
  list_id: string
): Promise<{ data?: PendingInvitation[]; error?: string }> => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();
    const { data, error } = await supabase.rpc(
      "get_list_pending_invitations",
      { p_list_id: list_id }
    );
    if (error) {
      const msg = error.message || "";
      if (msg.includes("FRBDN") || error.code === "FRBDN") {
        return { error: "No tienes permisos para ver las invitaciones pendientes." };
      }
      throw new Error("No se pudieron obtener las invitaciones pendientes.");
    }
    return { data: (data ?? []) as PendingInvitation[] };
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const cancelListInvitation = async (
  invitation_id: string
): Promise<{ error?: string }> => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();
    const { error } = await supabase.rpc("cancel_list_invitation", {
      p_invitation_id: invitation_id,
    });
    if (error) {
      const msg = error.message || "";
      if (msg.includes("INVNF") || error.code === "INVNF") {
        return { error: "La invitación no existe o ya fue procesada." };
      }
      if (msg.includes("FRBDN") || error.code === "FRBDN") {
        return { error: "No tienes permisos para cancelar esta invitación." };
      }
      throw new Error("No se pudo cancelar la invitación.");
    }
    return {};
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const updateListMemberRole = async (
  list_id: string,
  target_user_id: string,
  new_role: "admin" | "editor" | "reader"
): Promise<{ error?: string }> => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();
    const { error } = await supabase.rpc("update_list_member_role", {
      p_list_id: list_id,
      p_target_user_id: target_user_id,
      p_new_role: new_role,
    });
    if (error) {
      const msg = error.message || "";
      if (msg.includes("FRBDN") || error.code === "FRBDN") {
        return { error: "No tienes permisos para cambiar este rol." };
      }
      if (msg.includes("INVRL") || error.code === "INVRL") {
        return { error: "Rol inválido." };
      }
      if (msg.includes("USRNF") || error.code === "USRNF") {
        return { error: "El usuario no es miembro de esta lista." };
      }
      throw new Error(msg || "No se pudo actualizar el rol.");
    }
    return {};
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const removeListMember = async (
  list_id: string,
  target_user_id: string
): Promise<{ error?: string }> => {
  try {
    const { supabase } = await getAuthenticatedSupabaseClient();
    const { error } = await supabase.rpc("remove_list_member", {
      p_list_id: list_id,
      p_target_user_id: target_user_id,
    });
    if (error) {
      const msg = error.message || "";
      if (msg.includes("FRBDN") || error.code === "FRBDN") {
        return { error: "No tienes permisos para eliminar a este miembro." };
      }
      if (msg.includes("USRNF") || error.code === "USRNF") {
        return { error: "El usuario no es miembro de esta lista." };
      }
      throw new Error(msg || "No se pudo eliminar al miembro.");
    }
    return {};
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};

export const deleteMultipleItems = async (
  listIds: string[],
  folderOptions: { folderId: string; option: "keep_lists" | "delete_contents" }[]
): Promise<{ success?: boolean; error?: string }> => {
  try {
    const listIdsValidation = z.array(z.string().uuid()).safeParse(listIds);
    const foldersValidation = z
      .array(
        z.object({
          folderId: z.string().uuid(),
          option: z.enum(["keep_lists", "delete_contents"]),
        }),
      )
      .safeParse(folderOptions);

    if (!listIdsValidation.success || !foldersValidation.success) {
      return { error: "INVALID_ARGUMENT" };
    }

    const foldersKeepLists = foldersValidation.data
      .filter((f) => f.option === "keep_lists")
      .map((f) => f.folderId);
    const foldersDeleteContents = foldersValidation.data
      .filter((f) => f.option === "delete_contents")
      .map((f) => f.folderId);

    const { supabase } = await getAuthenticatedSupabaseClient();

    const { data, error } = await supabase.rpc("delete_sidebar_items", {
      p_list_ids: listIdsValidation.data,
      p_folders_keep_lists: foldersKeepLists,
      p_folders_delete_contents: foldersDeleteContents,
    });

    if (error) {
      return { error: "DELETE_ITEMS_FAILED" };
    }

    const payload = data as { success?: boolean; code?: string } | null;
    if (!payload?.success) {
      return { error: payload?.code ?? "DELETE_ITEMS_FAILED" };
    }

    return { success: true };
  } catch (error: unknown) {
    if (error instanceof Error) return { error: error.message };
    return { error: UNKNOWN_ERROR_MESSAGE };
  }
};