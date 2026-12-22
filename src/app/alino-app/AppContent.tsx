"use client";

import { AnimatePresence, motion } from "motion/react";

import { RealtimeProvider } from "@/components/providers/RealtimeProvider";
import { useSidebarStateStore } from "@/store/useSidebarStateStore";
import { useDeferredLoading } from "@/hooks/useDeferredLoading";

import dynamic from "next/dynamic";
import { ConfigSection } from "./components/ConfigSection";
import { Sidebar } from "./components/Sidebar";
import { NotificationsSection } from "./components/Notifications";
import { StreakSection } from "./components/StreakSection";
import { ShopSection } from "./components/ShopSection";
import { AchievementsSection } from "./components/AchievementsSection";
import { CompanionOverlayHost } from "./components/CompanionOverlayHost";
import { FloatingLayer } from "./components/FloatingLayer";
import { useAchievementsStore } from "@/store/useAchievementsStore";

import styles from "./AlinoAppLayout.module.css";
import { ModalRenderer } from "@/components/ui/ModalRenderer";

import { useUserPreferencesStore } from "@/store/useUserPreferencesStore";
import { usePlatformInfoStore } from "@/store/usePlatformInfoStore";
import { useGlobalShortcutsListener } from "@/hooks/useKeyboardShortcuts";
import { useOfflineSync } from "@/lib/offline/useOfflineSync";

const AIAssistantChat = dynamic(
  () =>
    import("./components/AIAssistantChat").then((m) => m.AIAssistantChat),
  { ssr: false },
);

const AchievementsGalleryModal = dynamic(
  () =>
    import("./components/AchievementsGallery").then(
      (m) => m.AchievementsGalleryModal,
    ),
  { ssr: false },
);

interface AppContentProps {
  children: React.ReactNode;
  canAccessAssistantChat: boolean;
}

export const AppContent = ({
  children,
  canAccessAssistantChat,
}: AppContentProps) => {
  useGlobalShortcutsListener();
  useOfflineSync();
  const isMobile = usePlatformInfoStore((state) => state.isMobile);
  const { sidebarCollapsed, sidebarPosition } = useUserPreferencesStore();
  const isAchievementsGalleryOpen = useAchievementsStore(
    (state) => state.isGalleryOpen,
  );

  const pendingListId = useSidebarStateStore((state) => state.pendingListId);
  const isNavigating = useDeferredLoading(pendingListId !== null, 150);

  const containerClassName = [
    styles.appContentContainer,
    !isMobile && sidebarPosition === "right" ? styles.sidebarRight : "",
    !isMobile && sidebarCollapsed ? "collapsed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={containerClassName}>
      <AnimatePresence>
        {isNavigating && (
          <motion.div
            initial={{ opacity: 0, scaleX: 0, transformOrigin: "0% 50%" }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              height: "2.5px",
              zIndex: 99999,
              backgroundColor: "var(--alino-secondary-color)",
              pointerEvents: "none",
            }}
          />
        )}
      </AnimatePresence>
      <RealtimeProvider />
      <ModalRenderer />
      {isAchievementsGalleryOpen && <AchievementsGalleryModal />}
      <FloatingLayer>
        <CompanionOverlayHost />
        {canAccessAssistantChat && <AIAssistantChat />}
      </FloatingLayer>
      <section className={styles.topButtons}>
        <StreakSection />
        <ShopSection />
        <AchievementsSection />
        <NotificationsSection />
        <ConfigSection />
      </section>
      <Sidebar />
      {children}
    </div>
  );
};
