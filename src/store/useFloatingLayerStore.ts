"use client";

import { create } from "zustand";

export type FloatingCorner = "bottom-right" | "bottom-left";

const STORAGE_KEY = "alino_floating_corner";

function readInitialCorner(): FloatingCorner {
  if (typeof window === "undefined") return "bottom-right";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "bottom-left" || stored === "bottom-right") {
      return stored;
    }
  } catch {
    void 0;
  }
  return "bottom-right";
}

interface FloatingLayerState {
  corner: FloatingCorner;
  setCorner: (corner: FloatingCorner) => void;
  toggleCorner: () => void;
  hydrateCorner: () => void;
}

export const useFloatingLayerStore = create<FloatingLayerState>((set) => ({
  corner: "bottom-right",
  setCorner: (corner) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, corner);
    } catch {
      void 0;
    }
    set({ corner });
  },
  toggleCorner: () => {
    set((state) => {
      const next: FloatingCorner =
        state.corner === "bottom-right" ? "bottom-left" : "bottom-right";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        void 0;
      }
      return { corner: next };
    });
  },
  hydrateCorner: () => {
    set({ corner: readInitialCorner() });
  },
}));
