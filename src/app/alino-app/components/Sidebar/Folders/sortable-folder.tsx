"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  memo,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import {
  draggable,
  dropTargetForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";

import { useTodoDataStore } from "@/store/useTodoDataStore";
import { usePlatformInfoStore } from "@/store/usePlatformInfoStore";
import { useDeleteFolder } from "@/hooks/todo/folders/useDeleteFolder";
import { useDeleteFolderWithContents } from "@/hooks/todo/folders/useDeleteFolderWithContents";

import { useOnClickOutside } from "@/hooks/useOnClickOutside";
import { useUserPreferencesStore } from "@/store/useUserPreferencesStore";
import { Checkbox } from "@/components/ui/Checkbox";
import { useSidebarSelectionStore } from "@/store/useSidebarSelectionStore";
import { useFocusHighlightStore } from "@/store/useFocusHighlightStore";
import {
  computeSidebarDropEdge,
  isSidebarDragData,
  removeCustomDragGhost,
  startCustomDragGhost,
  type SidebarDropEdge,
} from "../DraggableBoard/utils/sidebarDnd";

import { ListCard } from "../ListCard";
import { ConfigMenu } from "@/components/ui/ConfigMenu";
import { CounterAnimation } from "@/components/ui/CounterAnimation";
import { FolderInfoEdit } from "@/components/ui/FolderInfoEdit";

import { useUpdatePinnedFolder } from "@/hooks/todo/folders/useUpdatePinnedFolder";
import { useInsertList } from "@/hooks/todo/lists/useInsertList";
import { ColorPicker } from "@/components/ui/ColorPicker/ListColorPicker";
import { hexColorSchema, shortcodeEmojiSchema } from "@/lib/schemas/list/validation";
import { customToast } from "@/lib/toasts";

import { FolderType, ListsType } from "@/lib/schemas/app.types";
import { variants } from "../DraggableBoard/animations/variants";
import { useModalStore } from "@/store/useModalStore";

import { DeleteIcon, Edit, LoadingIcon, Pin, Unpin, PlusBoxIcon, SendIcon } from "@/components/ui/icons/icons";
import { SidebarTooltip } from "@/components/ui/SidebarTooltip";
import { compareRanks, calcRankForInsertion } from "@/lib/lexorank";
import styles from "./SortableFolder.module.css";

const EDIT_ICON = <Edit className={styles.iconAction} />;
const DELETE_ICON = <DeleteIcon className={styles.iconAction} />;
const PIN_ICON = <Pin className={styles.iconAction} />;
const UNPIN_ICON = <Unpin className={styles.iconAction} />;
const NEW_LIST_ICON = <PlusBoxIcon className={styles.iconAction} />;

const EMPTY_EXCLUDES: React.RefObject<HTMLElement>[] = [];

interface SortableFolderProps {
  folder: FolderType;
  lists: ListsType[] | null;
  isDragging?: boolean;
}

export const SortableFolder = memo(function SortableFolder({
  folder,
  lists,
  isDragging = false,
}: SortableFolderProps) {
  const [open, setOpen] = useState<boolean>(false);
  const [isNameChange, setIsNameChange] = useState<boolean>(false);
  const [colorTemp, setColorTemp] = useState<string | null>(
    folder.folder_color
  );

  const divRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const openConfirmationModal = useModalStore((s) => s.open);
  const { deleteFolder } = useDeleteFolder();
  const { deleteFolderWithContents } = useDeleteFolderWithContents();
  const isMobile = usePlatformInfoStore((state) => state.isMobile);
  const animations = useUserPreferencesStore((state) => state.animations);
  const sidebarCollapsed = useUserPreferencesStore(
    (state) => state.sidebarCollapsed
  );

  const isSelectionMode = useSidebarSelectionStore((s) => s.isSelectionMode);
  const toggleItemSelection = useSidebarSelectionStore(
    (s) => s.toggleItemSelection
  );
  const startSelectionMode = useSidebarSelectionStore(
    (s) => s.startSelectionMode
  );

  const isSelected = useSidebarSelectionStore(
    useCallback(
      (s) => s.selectedItems.some((x) => x.id === folder.folder_id),
      [folder.folder_id],
    ),
  );

  const isFocused = useFocusHighlightStore(
    (s) => s.target?.kind === "folder" && s.target.id === folder.folder_id,
  );
  const expandFolderId = useFocusHighlightStore((s) => s.expandFolderId);
  const expandNonce = useFocusHighlightStore((s) => s.expandNonce);

  useEffect(() => {
    if (expandFolderId === folder.folder_id && expandNonce > 0) {
      setOpen(true);
    }
  }, [expandFolderId, expandNonce, folder.folder_id]);

  const listsCount = useMemo(() => {
    if (lists) return lists.length;
    return Array.isArray(folder.memberships) && folder.memberships.length > 0
      ? folder.memberships[0].count
      : 0;
  }, [folder.memberships, lists]);

  const sortedLists = useMemo(() => {
    if (!lists || lists.length === 0) return lists;
    return [...lists].sort((a, b) =>
      compareRanks(
        { rank: a.rank, id: a.list_id },
        { rank: b.rank, id: b.list_id }
      )
    );
  }, [lists]);

  const listIds = useMemo(
    () => sortedLists?.map((item) => item.list_id),
    [sortedLists]
  );

  const [isCurrentlyDraggingThis, setIsCurrentlyDraggingThis] = useState(false);
  const [dropEdge, setDropEdge] = useState<SidebarDropEdge | null>(null);
  const folderNodeRef = useRef<HTMLDivElement | null>(null);

  const { updatePinnedFolder } = useUpdatePinnedFolder();
  const { insertList } = useInsertList();

  const [isCreatingList, setIsCreatingList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListColor, setNewListColor] = useState<string>("#87189d");
  const [newListEmoji, setNewListEmoji] = useState<string | null>(null);
  const newListInputRef = useRef<HTMLInputElement | null>(null);
  const newListContainerRef = useRef<HTMLDivElement | null>(null);

  const handleSetNewListColor = useCallback(
    (newColor: string | null, isTyping?: boolean) => {
      if (isTyping) {
        setNewListColor(newColor || "#87189d");
        setNewListEmoji(null);
        return;
      }
      const validation = hexColorSchema.safeParse(newColor);
      if (!validation.success) {
        setNewListColor("#87189d");
        setNewListEmoji(null);
        customToast.error(validation.error.issues[0].message);
        return;
      }
      setNewListColor(newColor || "#87189d");
      newListInputRef.current?.focus();
    },
    []
  );

  const handleSetNewListEmoji = useCallback((newEmoji: string | null) => {
    const validation = shortcodeEmojiSchema.safeParse(newEmoji);
    if (!validation.success) {
      setNewListEmoji(null);
      customToast.error(validation.error.issues[0].message);
    } else {
      setNewListEmoji(newEmoji);
    }
    newListInputRef.current?.focus();
  }, []);

  const resetNewListColor = useCallback(() => {
    setNewListColor("#87189d");
    setNewListEmoji(null);
  }, []);

  const handlePin = useCallback(() => {
    updatePinnedFolder(folder.folder_id, !folder.pinned);
  }, [updatePinnedFolder, folder.folder_id, folder.pinned]);

  const handleStartNewList = useCallback(() => {
    if (!open) {
      setOpen(true);
    }
    setNewListName("");
    setNewListColor("#87189d");
    setNewListEmoji(null);
    setIsCreatingList(true);
    setTimeout(() => {
      newListInputRef.current?.focus();
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }, 50);
  }, [open, setOpen]);

  const handleSaveNewList = useCallback(async () => {
    const formatText = newListName.replace(/\s+/g, " ").trim();
    if (!formatText || formatText.length > 30) return;
    const finalColor = newListColor || "#87189d";
    const finalEmoji = newListEmoji;
    setIsCreatingList(false);
    setNewListName("");
    setNewListColor("#87189d");
    setNewListEmoji(null);
    const topRank = calcRankForInsertion(sortedLists ?? [], 0);
    await insertList(formatText, finalColor, finalEmoji, folder.folder_id, topRank);
  }, [newListName, newListColor, newListEmoji, sortedLists, insertList, folder.folder_id]);

  const handleCancelNewList = useCallback(() => {
    setIsCreatingList(false);
    setNewListName("");
    setNewListColor("#87189d");
    setNewListEmoji(null);
  }, []);

  useOnClickOutside(
    newListContainerRef as React.RefObject<HTMLElement>,
    (e) => {
      if (!isCreatingList) return;
      const target = (e?.target instanceof Element
        ? e.target
        : (e?.target as Node)?.parentElement) as HTMLElement | null;
      if (
        target?.closest?.(
          ".color-picker-portal, .emoji-mart-picker, .ignore-sidebar-close, [id*='color-picker-container']"
        )
      ) {
        return;
      }
      handleCancelNewList();
    },
    EMPTY_EXCLUDES,
    "ignore-sidebar-close"
  );

  const canDragFolder = !isNameChange && !isSelectionMode && !folder.pinned;
  const folderPreviewDataRef = useRef({
    label: folder.folder_name,
    accentColor: colorTemp,
    count: listsCount,
    compact: sidebarCollapsed && !isMobile,
  });
  folderPreviewDataRef.current = {
    label: folder.folder_name,
    accentColor: colorTemp,
    count: listsCount,
    compact: sidebarCollapsed && !isMobile,
  };

  useEffect(() => {
    const headerEl = divRef.current;
    const containerEl = folderNodeRef.current;
    if (!headerEl || !containerEl) return;

    return combine(
      draggable({
        element: headerEl,
        canDrag: () => canDragFolder,
        getInitialData: () => ({
          kind: "folder",
          id: folder.folder_id,
          parentFolderId: null,
        }),
        onGenerateDragPreview: ({ nativeSetDragImage, location }) => {
          startCustomDragGhost(
            nativeSetDragImage,
            {
              sourceElement: headerEl,
              ...folderPreviewDataRef.current,
            },
            location.current.input.clientX,
            location.current.input.clientY,
          );
        },
        onDragStart: () => setIsCurrentlyDraggingThis(true),
        onDrop: () => {
          removeCustomDragGhost();
          setIsCurrentlyDraggingThis(false);
        },
      }),
      dropTargetForElements({
        element: headerEl,
        canDrop: ({ source }) => {
          if (folder.pinned) return false;
          if (!isSidebarDragData(source.data)) return false;
          if (source.data.kind === "folder" && source.data.id === folder.folder_id) {
            return false;
          }
          return true;
        },
        getData: ({ source, input, element }) => {
          const rect = element.getBoundingClientRect();
          const allowInside =
            isSidebarDragData(source.data) && source.data.kind === "list";
          const edge = computeSidebarDropEdge(input.clientY, rect, allowInside);
          return {
            kind: "folder",
            id: folder.folder_id,
            parentFolderId: null,
            edge,
          };
        },
        onDragEnter: ({ self }) => {
          const edge = self.data.edge;
          setDropEdge(
            edge === "top" || edge === "bottom" || edge === "inside"
              ? edge
              : null,
          );
        },
        onDrag: ({ self }) => {
          const edge = self.data.edge;
          setDropEdge(
            edge === "top" || edge === "bottom" || edge === "inside"
              ? edge
              : null,
          );
        },
        onDragLeave: () => setDropEdge(null),
        onDrop: () => setDropEdge(null),
      }),
    );
  }, [canDragFolder, folder.folder_id, folder.pinned]);

  const dynamicStyle = useMemo(() => {
    const borderColor =
      dropEdge === "inside" && !isCurrentlyDraggingThis
        ? "var(--alino-secondary-color)"
        : "var(--border-container-color)";

    return {
      opacity: isCurrentlyDraggingThis ? 0.35 : 1,
      border: `1px solid ${borderColor}`,
      "--bgColor": colorTemp ?? "transparent",
    } as React.CSSProperties;
  }, [isCurrentlyDraggingThis, dropEdge, colorTemp]);

  const handleDeleteWithContents = useCallback(async () => {
    deleteFolderWithContents(folder.folder_id);
  }, [deleteFolderWithContents, folder.folder_id]);

  const handleDelete = useCallback(async () => {
    deleteFolder(folder.folder_id);
  }, [deleteFolder, folder.folder_id]);

  const handleConfirm = useCallback(() => {
    openConfirmationModal({
      type: "confirmation",
      props: {
        text: `¿Eliminar "${folder.folder_name}"?`,
        additionalText:
          "¿Deseas eliminar la carpeta conservando las listas o eliminar todo su contenido?",
        actionButton: "Conservar listas",
        onConfirm: handleDelete,
        secondaryAction: {
          label: "Eliminar todo",
          onConfirm: handleDeleteWithContents,
        },
      },
    });
  }, [
    openConfirmationModal,
    folder.folder_name,
    handleDelete,
    handleDeleteWithContents,
  ]);

  const handleInfoEdit = useCallback(() => {
    setIsNameChange(true);
  }, []);

  const handleStartMultiDelete = useCallback(() => {
    startSelectionMode({
      id: folder.folder_id,
      kind: "folder",
      name: folder.folder_name,
    });
  }, [startSelectionMode, folder]);

  const configOptions = useMemo(() => {
    return [
      {
        name: "Editar",
        icon: EDIT_ICON,
        action: handleInfoEdit,
        enabled: true,
      },
      {
        name: folder.pinned ? "Desfijar" : "Fijar",
        icon: folder.pinned ? UNPIN_ICON : PIN_ICON,
        action: handlePin,
        enabled: true,
      },
      {
        name: "Nueva lista",
        icon: NEW_LIST_ICON,
        action: handleStartNewList,
        enabled: true,
      },
      {
        name: "Eliminar múltiple",
        icon: DELETE_ICON,
        action: handleStartMultiDelete,
        enabled: true,
        variant: "critical" as const,
      },
      {
        name: "Eliminar",
        icon: DELETE_ICON,
        action: handleConfirm,
        enabled: true,
        variant: "critical" as const,
      },
    ].filter((bs) => bs.enabled);
  }, [
    handleStartNewList,
    handleInfoEdit,
    handlePin,
    folder.pinned,
    handleConfirm,
    handleStartMultiDelete,
  ]);

  useEffect(() => {
    if (isNameChange) {
      document.getElementById(`folder-info-edit-container-${folder.folder_id}`)?.focus();
    }
  }, [isNameChange, folder.folder_id]);

  useOnClickOutside(divRef, (e) => {
    const target = e.target as HTMLElement;
    if (
      target.closest(".color-picker-portal") ||
      target.closest(".config-menu-portal")
    ) {
      return;
    }
    setIsNameChange(false);
    setColorTemp(folder.folder_color);
  });

  const toggleOpen = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isSelectionMode) {
        toggleItemSelection({
          id: folder.folder_id,
          kind: "folder",
          name: folder.folder_name,
        });
        return;
      }
      if (!isNameChange) {
        setOpen((prev) => !prev);
      }
    },
    [isNameChange, isSelectionMode, folder, toggleItemSelection]
  );

  const folderContent = (
    <div className={styles.folderWrapper}>
      {dropEdge === "top" && <div className={styles.dropIndicatorTop} />}
      {dropEdge === "bottom" && <div className={styles.dropIndicatorBottom} />}
      <div
        ref={folderNodeRef}
        data-folder-id={folder.folder_id}
        data-folder-container="true"
        className={`${styles.folderContainer}${isFocused ? " alino-entity-focused" : ""}`}
        style={dynamicStyle}
        data-open={open}
      >

      <motion.div
        className={styles.folderHeader}
        ref={divRef}
        onClick={toggleOpen}
      >
        <AnimatePresence>
          {isSelectionMode && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 24, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              style={{ overflow: "hidden", flexShrink: 0 }}
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                toggleItemSelection({
                  id: folder.folder_id,
                  kind: "folder",
                  name: folder.folder_name,
                });
              }}
            >
              <div className={styles.checkboxContainer}>
                <Checkbox status={isSelected} handleUpdateStatus={() => { }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className={styles.infoEditContainer}>
          <FolderInfoEdit
            folder={folder}
            isNameChange={isNameChange}
            setIsNameChange={setIsNameChange}
            colorTemp={colorTemp}
            setColorTemp={setColorTemp}
            folderOpen={open}
            hideText={!isMobile && sidebarCollapsed}
          />
        </div>

        {!isNameChange && (
          <div className={styles.buttonsContainer}>
            {folder.pinned && (
              <div className={styles.pinContainer}>
                <Pin className={styles.pinIcon} />
              </div>
            )}
            {isMobile ? (
              <section className={styles.rightButtonsMobile}>
                {!isSelectionMode && (
                  <div className={styles.moreConfigMenuMobile}>
                    <ConfigMenu
                      iconWidth="23px"
                      configOptions={configOptions}
                      idScrollArea="list-container"
                      uniqueId={`folder-config-${folder.folder_id}`}
                    />
                  </div>
                )}
                <div className={styles.counterMobile}>
                  <CounterAnimation value={listsCount} />
                </div>
              </section>
            ) : (
              <div className={styles.configsContainer}>
                <div
                  className={styles.moreConfigMenu}
                  style={
                    isSelectionMode
                      ? { pointerEvents: "none", opacity: 0 }
                      : undefined
                  }
                >
                  <ConfigMenu
                    iconWidth="23px"
                    configOptions={configOptions}
                    idScrollArea="list-container"
                    uniqueId={`folder-config-${folder.folder_id}`}
                  />
                </div>
                <div
                  className={styles.counter}
                  style={isSelectionMode ? { opacity: 1 } : undefined}
                >
                  <CounterAnimation value={listsCount} />
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>

      {open && (
        <motion.div
          key={`folder-lists-${folder.folder_id}`}
          ref={scrollContainerRef}
          layout="position"
          layoutDependency={open}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`${styles.listWrapper} ${isDragging ? styles.draggingActive : ""
            }`}
          style={{ maxHeight: sidebarCollapsed ? "260px" : "290px" }}
        >
          <AnimatePresence mode="wait">
              <motion.div
                key="content"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={styles.motionListWrapper}
              >
                <div ref={newListContainerRef} className={styles.newListFormWrapper}>
                    <AnimatePresence mode="popLayout">
                      {isCreatingList && (
                        <motion.div
                          key="folder-new-list-card"
                          className={styles.newListCard}
                          initial={animations ? { scale: 0.98, opacity: 0 } : undefined}
                          animate={animations ? { scale: 1, opacity: 1 } : undefined}
                          exit={animations ? { scale: 0.98, opacity: 0 } : undefined}
                          transition={{
                            duration: 0.18,
                            ease: "easeOut",
                          }}
                        >
                          <div className={styles.newListColorPicker}>
                            <ColorPicker
                              color={newListColor}
                              setColor={handleSetNewListColor}
                              emoji={newListEmoji}
                              setEmoji={handleSetNewListEmoji}
                              setOriginalColor={resetNewListColor}
                              uniqueId={`folder-${folder.folder_id}-new-list`}
                            />
                          </div>
                          <input
                            ref={newListInputRef}
                            autoFocus
                            maxLength={30}
                            type="text"
                            placeholder="Nombre de la lista"
                            value={newListName}
                            onChange={(e) => setNewListName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleSaveNewList();
                              } else if (e.key === "Escape") {
                                e.preventDefault();
                                handleCancelNewList();
                              }
                            }}
                            className={styles.newListInput}
                            aria-label="Nombre de la lista"
                          />
                          <button
                            type="button"
                            onClick={handleSaveNewList}
                            onMouseDown={(e) => e.preventDefault()}
                            disabled={!newListName.trim()}
                            className={styles.newListSendButton}
                            title="Crear lista"
                            aria-label="Crear lista"
                          >
                            <SendIcon
                              style={{
                                width: 18,
                                stroke: "var(--icon-color)",
                                strokeWidth: 2,
                              }}
                            />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  {sortedLists && sortedLists.length > 0 ? (
                    sortedLists.map((list, index) => (
                      <motion.div
                        key={list.list_id}
                        custom={index}
                        variants={animations ? variants : undefined}
                        initial="initial"
                        animate="visible"
                        exit="exit"
                        layout={!isDragging ? "position" : false}
                        className={styles.motionListWrapper}
                      >
                        <ListCard list={list} inFolder />
                      </motion.div>
                    ))
                  ) : (
                    <p className={styles.emptyIndicator}>Arrastra una lista aquí</p>
                  )}
                  <div className={styles.sentinel} />
                </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
      </div>
    </div>
  );

  return (
    <SidebarTooltip
      label={folder.folder_name}
      enabled={sidebarCollapsed && !isMobile && !open}
    >
      {({ triggerRef, onMouseEnter, onMouseLeave }) => (
        <div
          ref={(node) => {
            (triggerRef as React.MutableRefObject<HTMLElement | null>).current =
              node;
          }}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
        >
          {folderContent}
        </div>
      )}
    </SidebarTooltip>
  );
});
