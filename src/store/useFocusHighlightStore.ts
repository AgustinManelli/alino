"use client";

import { create } from "zustand";

export type FocusEntityKind = "task" | "list" | "folder";

export interface FocusTarget {
  kind: FocusEntityKind;
  id: string;
}

interface FocusHighlightState {
  target: FocusTarget | null;
  expandFolderId: string | null;
  expandNonce: number;
  setFocus: (target: FocusTarget, folderToExpand?: string | null) => void;
  requestExpandFolder: (folderId: string) => void;
  clearFocus: () => void;
}

let clearTimer: ReturnType<typeof setTimeout> | null = null;
let clickListenerAttached = false;

function scheduleClear(clearFn: () => void) {
  if (clearTimer) {
    clearTimeout(clearTimer);
    clearTimer = null;
  }

  clearTimer = setTimeout(() => {
    clearFn();
    clearTimer = null;
  }, 3200);

  if (typeof document !== "undefined" && !clickListenerAttached) {
    clickListenerAttached = true;
    const handlePointerDown = () => {
      clickListenerAttached = false;
      document.removeEventListener("pointerdown", handlePointerDown);
      clearFn();
    };
    setTimeout(() => {
      if (clickListenerAttached) {
        document.addEventListener("pointerdown", handlePointerDown, {
          once: true,
        });
      }
    }, 350);
  }
}

export const useFocusHighlightStore = create<FocusHighlightState>((set, get) => ({
  target: null,
  expandFolderId: null,
  expandNonce: 0,
  setFocus: (target, folderToExpand = null) => {
    set((state) => ({
      target,
      expandFolderId: folderToExpand ?? state.expandFolderId,
      expandNonce: folderToExpand ? state.expandNonce + 1 : state.expandNonce,
    }));
    scheduleClear(() => get().clearFocus());
  },
  requestExpandFolder: (folderId) => {
    set((state) => ({
      expandFolderId: folderId,
      expandNonce: state.expandNonce + 1,
    }));
  },
  clearFocus: () => {
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    set({ target: null });
  },
}));
