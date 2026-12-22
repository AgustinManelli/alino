"use client";

import { useEffect, useRef, useState } from "react";
import {
  dropTargetForElements,
  monitorForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { useShallow } from "zustand/shallow";
import { LexoRank } from "lexorank";

import { useTodoDataStore } from "@/store/useTodoDataStore";
import { useUserPreferencesStore } from "@/store/useUserPreferencesStore";
import { useFocusHighlightStore } from "@/store/useFocusHighlightStore";
import { useUpdateIndexList } from "@/hooks/todo/lists/useUpdateIndexList";
import { useUpdateIndexFolders } from "@/hooks/todo/folders/useUpdateIndexFolders";
import { calcRankForInsertion, compareRanks, parseRank } from "@/lib/lexorank";
import type { ListsType, FolderType } from "@/lib/schemas/app.types";

import { useCombinedItems } from "./hooks/useCombinedItems";
import {
  isSidebarDragData,
  isSidebarDropTargetData,
  removeCustomDragGhost,
  updateCustomDragGhostPosition,
} from "./utils/sidebarDnd";
import { PinnedLists } from "./parts/PinnedLists";
import { RootItems } from "./parts/RootItems";

function computeAppendedRankWithPagination(
  remainingRanks: Array<{ rank: string | null | undefined }>,
  maxRankFromDb: string | null | undefined,
  hasMore: boolean,
): string {
  if (hasMore && maxRankFromDb) {
    const localLast =
      remainingRanks.length > 0
        ? remainingRanks[remainingRanks.length - 1].rank
        : null;
    let highest = parseRank(maxRankFromDb) ?? LexoRank.middle();
    if (localLast) {
      const parsedLocal = parseRank(localLast);
      if (parsedLocal && parsedLocal.compareTo(highest) > 0) {
        highest = parsedLocal;
      }
    }
    return highest.genNext().toString();
  }
  return calcRankForInsertion(remainingRanks, remainingRanks.length);
}

export const DraggableBoard = () => {
  const { lists, folders } = useTodoDataStore(
    useShallow((state) => ({
      lists: state.lists,
      folders: state.folders,
    })),
  );
  const { updateIndexList } = useUpdateIndexList();
  const { updateIndexFolders } = useUpdateIndexFolders();
  const requestExpandFolder = useFocusHighlightStore(
    (s) => s.requestExpandFolder,
  );
  const animations = useUserPreferencesStore(useShallow((s) => s.animations));

  const { topLevelItems, pinnedItems } = useCombinedItems(lists, folders);
  const [isDraggingAny, setIsDraggingAny] = useState(false);
  const [isOverRootEnd, setIsOverRootEnd] = useState(false);

  const rootEndRef = useRef<HTMLDivElement | null>(null);
  const expandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoveredFolderRef = useRef<string | null>(null);

  useEffect(() => {
    const el = rootEndRef.current;
    if (!el) return;

    return dropTargetForElements({
      element: el,
      canDrop: ({ source }) => isSidebarDragData(source.data),
      getData: () => ({
        kind: "root-end",
        id: "root-end",
        parentFolderId: null,
        edge: "bottom",
      }),
      onDragEnter: () => setIsOverRootEnd(true),
      onDragLeave: () => setIsOverRootEnd(false),
      onDrop: () => setIsOverRootEnd(false),
    });
  }, []);

  useEffect(() => {
    const clearExpandTimer = () => {
      if (expandTimerRef.current) {
        clearTimeout(expandTimerRef.current);
        expandTimerRef.current = null;
      }
      hoveredFolderRef.current = null;
    };

    const cleanup = monitorForElements({
      canMonitor: ({ source }) => isSidebarDragData(source.data),
      onDragStart: () => {
        setIsDraggingAny(true);
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          try {
            navigator.vibrate(15);
          } catch {
            void 0;
          }
        }
      },
      onDrag: ({ source, location }) => {
        updateCustomDragGhostPosition(
          location.current.input.clientX,
          location.current.input.clientY,
        );
        const sourceData = source.data;
        if (!isSidebarDragData(sourceData) || sourceData.kind !== "list") {
          clearExpandTimer();
          return;
        }

        const primaryTarget = location.current.dropTargets[0];
        if (!primaryTarget || !isSidebarDropTargetData(primaryTarget.data)) {
          clearExpandTimer();
          return;
        }

        if (
          primaryTarget.data.kind === "folder" &&
          primaryTarget.data.edge === "inside"
        ) {
          const folderId = primaryTarget.data.id;
          if (hoveredFolderRef.current !== folderId) {
            clearExpandTimer();
            hoveredFolderRef.current = folderId;
            expandTimerRef.current = setTimeout(() => {
              requestExpandFolder(folderId);
            }, 480);
          }
        } else {
          clearExpandTimer();
        }
      },
      onDrop: ({ source, location }) => {
        clearExpandTimer();
        removeCustomDragGhost();
        setIsDraggingAny(false);

        const sourceData = source.data;
        if (!isSidebarDragData(sourceData)) return;

        const primaryTarget = location.current.dropTargets[0];
        if (!primaryTarget || !isSidebarDropTargetData(primaryTarget.data)) {
          return;
        }

        const targetData = primaryTarget.data;
        if (sourceData.kind === targetData.kind && sourceData.id === targetData.id) {
          return;
        }

        const state = useTodoDataStore.getState();
        const currentLists = state.lists;
        const currentFolders = state.folders;

        const rootPeers = [
          ...currentFolders
            .filter((f) => !f.pinned)
            .map((f) => ({ kind: "folder" as const, id: f.folder_id, rank: f.rank ?? "" })),
          ...currentLists
            .filter((l) => l.folder == null && !l.pinned)
            .map((l) => ({ kind: "list" as const, id: l.list_id, rank: l.rank ?? "" })),
        ].sort((a, b) => compareRanks(a, b));

        if (sourceData.kind === "folder") {
          const remaining = rootPeers.filter(
            (p) => !(p.kind === "folder" && p.id === sourceData.id),
          );
          if (targetData.kind === "root-end") {
            const newRank = calcRankForInsertion(remaining, remaining.length);
            updateIndexFolders(sourceData.id, newRank);
            return;
          }
          const targetIndex = remaining.findIndex((p) => p.id === targetData.id);
          if (targetIndex === -1) return;

          const insertIndex =
            targetData.edge === "bottom" ? targetIndex + 1 : targetIndex;
          const newRank = calcRankForInsertion(remaining, insertIndex);
          updateIndexFolders(sourceData.id, newRank);
          return;
        }

        const sourceList = currentLists.find((l) => l.list_id === sourceData.id);
        if (!sourceList) return;
        const sourceFolderId = sourceList.folder ?? null;

        if (targetData.kind === "root-end") {
          const remainingRoot = rootPeers.filter(
            (p) => !(p.kind === "list" && p.id === sourceData.id),
          );
          const rootPagination = state.listsPagination["root"];
          const hasMoreRoot = Boolean(rootPagination?.hasMore);
          const newRank = computeAppendedRankWithPagination(
            remainingRoot,
            remainingRoot[remainingRoot.length - 1]?.rank,
            hasMoreRoot,
          );
          updateIndexList(sourceData.id, null, newRank, sourceFolderId);
          return;
        }

        if (targetData.kind === "folder" && targetData.edge === "inside") {
          const targetFolderId = targetData.id;
          const folderLists = currentLists
            .filter((l) => l.folder === targetFolderId && !l.pinned)
            .sort((a, b) =>
              compareRanks(
                { rank: a.rank, id: a.list_id },
                { rank: b.rank, id: b.list_id },
              ),
            );
          const remaining = folderLists.filter((l) => l.list_id !== sourceData.id);
          const targetFolder = currentFolders.find(
            (f) => f.folder_id === targetFolderId,
          );
          const pagination = state.listsPagination[targetFolderId];
          const hasMore = !pagination || pagination.hasMore;
          const newRank = computeAppendedRankWithPagination(
            remaining,
            targetFolder?.max_rank,
            hasMore,
          );
          updateIndexList(sourceData.id, targetFolderId, newRank, sourceFolderId);
          return;
        }

        if (targetData.kind === "list" && targetData.parentFolderId !== null) {
          const targetFolderId = targetData.parentFolderId;
          const folderLists = currentLists
            .filter((l) => l.folder === targetFolderId && !l.pinned)
            .sort((a, b) =>
              compareRanks(
                { rank: a.rank, id: a.list_id },
                { rank: b.rank, id: b.list_id },
              ),
            );
          const remaining = folderLists.filter((l) => l.list_id !== sourceData.id);
          const targetIndex = remaining.findIndex((l) => l.list_id === targetData.id);
          if (targetIndex === -1) return;

          const insertIndex =
            targetData.edge === "bottom" ? targetIndex + 1 : targetIndex;
          const newRank = calcRankForInsertion(remaining, insertIndex);
          updateIndexList(sourceData.id, targetFolderId, newRank, sourceFolderId);
          return;
        }

        const remainingRoot = rootPeers.filter(
          (p) => !(p.kind === "list" && p.id === sourceData.id),
        );
        const targetIndex = remainingRoot.findIndex((p) => p.id === targetData.id);
        if (targetIndex === -1) return;

        const insertIndex =
          targetData.edge === "bottom" ? targetIndex + 1 : targetIndex;

        const rootPagination = state.listsPagination["root"];
        const hasMoreRoot = Boolean(rootPagination?.hasMore);
        const newRank =
          insertIndex >= remainingRoot.length && hasMoreRoot
            ? computeAppendedRankWithPagination(
                remainingRoot,
                remainingRoot[remainingRoot.length - 1]?.rank,
                true,
              )
            : calcRankForInsertion(remainingRoot, insertIndex);

        updateIndexList(sourceData.id, null, newRank, sourceFolderId);
      },
    });

    return () => {
      clearExpandTimer();
      removeCustomDragGhost();
      cleanup();
    };
  }, [requestExpandFolder, updateIndexFolders, updateIndexList]);

  const unpinnedTopLevel = topLevelItems.filter(
    (item) =>
      !(item.kind === "list" && (item.data as ListsType).pinned) &&
      !(item.kind === "folder" && (item.data as FolderType).pinned),
  );

  return (
    <>
      <PinnedLists
        pinnedItems={pinnedItems}
        allLists={lists}
        isDraggingAny={isDraggingAny}
        animations={animations}
      />
      <RootItems
        items={unpinnedTopLevel}
        isDraggingAny={isDraggingAny}
        animations={animations}
      />
      <div
        ref={rootEndRef}
        style={{
          position: "relative",
          flex: "1 1 80px",
          minHeight: "80px",
          width: "100%",
        }}
      >
        {isOverRootEnd && (
          <div
            style={{
              position: "absolute",
              top: "0px",
              left: "8px",
              right: "8px",
              height: "3px",
              borderRadius: "5px",
              backgroundColor: "var(--alino-secondary-color)",
              pointerEvents: "none",
              zIndex: 30,
            }}
          />
        )}
      </div>
    </>
  );
};
