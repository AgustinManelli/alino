"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence } from "motion/react";

import { useTranslation } from "react-i18next";
import { performLogout } from "@/lib/auth/client-actions";
import { customToast } from "@/lib/toasts";
import { useNavigationLoader } from "@/hooks/useNavigationLoader";

import dynamic from "next/dynamic";
import { ModalBox } from "@/components/ui/ModalOptionsBox";
import { CloudIndicator } from "./CloudIndicator";
import { ThemeSelector } from "@/components/ui/ThemeSelector";

const ConfigModal = dynamic(
  () => import("../ConfigModal").then((m) => m.ConfigModal),
  { ssr: false },
);

const ConfigUser = dynamic(() => import("../ConfigUser"), { ssr: false });

import {
  Config,
  LogOut,
  UserIcon,
} from "@/components/ui/icons/icons";
import styles from "./ConfigSection.module.css";
import { useUserDataStore } from "@/store/useUserDataStore";
import { UserAvatar } from "@/components/ui/UserAvatar/UserAvatar";

export const ConfigSection = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [configActive, setConfigActive] = useState<boolean>(false);

  const configUserActive = useUserDataStore((state) => state.configUserActive);
  const setConfigUserActive = useUserDataStore(
    (state) => state.setConfigUserActive,
  );
  const { t } = useTranslation(["auth", "common"]);
  const { setLoading } = useNavigationLoader();

  const user = useUserDataStore((state) => state.user);

  const iconRef = useRef<HTMLDivElement>(null);

  const avatar_url = user?.avatar_url;
  const display_name = user?.display_name;
  const username = user?.username;
  const tier = (user as { tier?: string } | null)?.tier || "free";

  const logout = async () => {
    setIsOpen(false);
    setLoading(true);
    const { errorCode } = await performLogout({ scope: "local" });
    if (errorCode) {
      setLoading(false);
      customToast.error(
        t("auth:errors.title"),
        t(`auth:errors.${errorCode}`, { defaultValue: t("auth:errors.UNKNOWN_ERROR") }),
      );
    }
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
  };

  const handleOpenConfig = () => {
    setIsOpen(false);
    setConfigActive(true);
  };

  const handleCloseConfig = () => {
    setConfigActive(false);
  };

  const handleOpenConfigUser = () => {
    setIsOpen(false);
    setConfigUserActive(true);
  };

  const userHeader = (
    <div className={styles.userHeader}>
      <p className={styles.displayName}>
        {display_name ? display_name : t("common:menu.defaultUser")}
      </p>
      <div className={styles.subtitleWrapper}>
        <p className={styles.username}>{`@${username ? username : "user"}`}</p>
        <span className={`${styles.tierBadge} ${styles[tier]}`}>
          {tier.toUpperCase()}
        </span>
      </div>
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {configActive && <ConfigModal handleCloseConfig={handleCloseConfig} />}
      </AnimatePresence>
      <AnimatePresence>{configUserActive && <ConfigUser />}</AnimatePresence>
      <div className={styles.configSection}>
        <CloudIndicator />
        <div
          className={styles.configButton}
          onClick={handleToggle}
          ref={iconRef}
        >
          <UserAvatar
            avatarUrl={avatar_url}
            username={username}
            size={36}
            style={{ borderRadius: "15px" }}
          />
        </div>
        {isOpen && (
          <ModalBox
            onClose={handleClose}
            iconRef={iconRef}
            headerSlot={userHeader}
          >
            <ModalBox.Separator />
            <ModalBox.Content>
              <ThemeSelector />
              <ModalBox.Option
                text={t("common:menu.myAccount")}
                action={handleOpenConfigUser}
              >
                <UserIcon style={iconStyles} />
              </ModalBox.Option>
              <ModalBox.Option
                text={t("common:menu.settings")}
                action={handleOpenConfig}
              >
                <Config style={iconStyles} />
              </ModalBox.Option>
              <ModalBox.Separator />
              <ModalBox.Option text={t("common:menu.signOut")} action={logout}>
                <LogOut style={iconStyles} />
              </ModalBox.Option>
            </ModalBox.Content>
          </ModalBox>
        )}
      </div>
    </>
  );
};

const iconStyles = {
  width: "18px",
  height: "18px",
  strokeWidth: "2",
  stroke: "var(--text)",
} as React.CSSProperties;
