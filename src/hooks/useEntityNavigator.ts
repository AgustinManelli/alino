"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useFocusHighlightStore } from "@/store/useFocusHighlightStore";
import { usePlatformInfoStore } from "@/store/usePlatformInfoStore";
import { useSidebarStateStore } from "@/store/useSidebarStateStore";
import { useTodoDataStore } from "@/store/useTodoDataStore";
import { useUserPreferencesStore } from "@/store/useUserPreferencesStore";

export interface NavigableEntity {
  kind: "task" | "list" | "folder";
  id: string;
  listId?: string | null;
  folderId?: string | null;
}

function scrollEntityIntoView(selector: string, attempt = 0): void {
  if (typeof document === "undefined") return;
  const element = document.querySelector(selector);
  if (element instanceof HTMLElement) {
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  if (attempt < 14) {
    setTimeout(() => scrollEntityIntoView(selector, attempt + 1), 120);
  }
}

export function useEntityNavigator() {
  const router = useRouter();
  const isMobile = usePlatformInfoStore((s) => s.isMobile);
  const setNavbarStatus = useSidebarStateStore((s) => s.setNavbarStatus);
  const setSidebarCollapsed = useUserPreferencesStore(
    (s) => s.setSidebarCollapsed,
  );
  const setFocus = useFocusHighlightStore((s) => s.setFocus);
  const requestExpandFolder = useFocusHighlightStore(
    (s) => s.requestExpandFolder,
  );

  return useCallback(
    (entity: NavigableEntity) => {
      const lists = useTodoDataStore.getState().lists;

      if (entity.kind === "task") {
        const listId =
          entity.listId ||
          useTodoDataStore
            .getState()
            .tasks.find((t) => t.task_id === entity.id)?.list_id ||
          null;

        const parentFolderId =
          entity.folderId ||
          (listId
            ? lists.find((l) => l.list_id === listId)?.folder ?? null
            : null);

        if (isMobile) {
          setNavbarStatus(false);
          window.dispatchEvent(new CustomEvent("alino-close-assistant-chat"));
        }

        if (parentFolderId) {
          requestExpandFolder(parentFolderId);
        }

        if (listId) {
          router.push(`/alino-app/${listId}`);
        }

        setFocus({ kind: "task", id: entity.id }, parentFolderId);
        scrollEntityIntoView(`[data-task-id="${entity.id}"]`);
        return;
      }

      if (entity.kind === "list") {
        const parentFolderId =
          entity.folderId ||
          lists.find((l) => l.list_id === entity.id)?.folder ||
          null;

        if (isMobile) {
          setNavbarStatus(true);
          window.dispatchEvent(new CustomEvent("alino-close-assistant-chat"));
        } else {
          setSidebarCollapsed(false);
        }

        if (parentFolderId) {
          requestExpandFolder(parentFolderId);
        }

        setFocus({ kind: "list", id: entity.id }, parentFolderId);
        scrollEntityIntoView(`[data-list-id="${entity.id}"]`);
        return;
      }

      if (entity.kind === "folder") {
        if (isMobile) {
          setNavbarStatus(true);
          window.dispatchEvent(new CustomEvent("alino-close-assistant-chat"));
        } else {
          setSidebarCollapsed(false);
        }

        requestExpandFolder(entity.id);
        setFocus({ kind: "folder", id: entity.id }, entity.id);
        scrollEntityIntoView(`[data-folder-id="${entity.id}"]`);
      }
    },
    [isMobile, router, setFocus, requestExpandFolder, setNavbarStatus, setSidebarCollapsed],
  );
}
