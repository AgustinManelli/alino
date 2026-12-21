"use client";

import { useState, useRef, useEffect, memo, useCallback, useMemo } from "react";
import { useShallow } from "zustand/shallow";
import { animate } from "motion";
import { motion } from "motion/react";
import type { Variants } from "motion/react";
import { useSortable } from "@dnd-kit/sortable";

import { useUserPreferencesStore } from "@/store/useUserPreferencesStore";
import { useTodoDataStore } from "@/store/useTodoDataStore";
import { useDeleteTask } from "@/hooks/todo/tasks/useDeleteTask";
import { useUpdateTaskCompleted } from "@/hooks/todo/tasks/useUpdateTaskCompleted";
import { useUpdateTaskName } from "@/hooks/todo/tasks/useUpdateTaskName";
import { useModalStore } from "@/store/useModalStore";
import { useDashboardStore } from "@/store/useDashboardStore";
import { useFocusHighlightStore } from "@/store/useFocusHighlightStore";
import type { TaskType } from "@/lib/schemas/app.types";
import Link from "next/link";

import { ConfigMenu } from "@/components/ui/ConfigMenu";
import { TimeLimitBox } from "@/components/ui/TimeLimitBox";
import { Checkbox } from "@/components/ui/Checkbox";
import { playTaskCompletionSound } from "@/lib/utils/taskSound";
import { linkifyWithIcon } from "@/utils/linkify";
import { WavyStrikethrough } from "@/components/ui/WavyStrikethrough";
import {
  DeleteIcon,
  Edit,
  Note,
  SplitIcon,
  DragDropVerticalIcon,
  ArrowLeft,
} from "@/components/ui/icons/icons";
import { isHtmlContent } from "@/components/ui/RichTextEditor/richTextUtils";

import { InlineEditWrapper } from "./parts/InlineEditWrapper";
import styles from "./TaskCard.module.css";
import { ToolbarAnimated } from "../TaskInput/parts/ToolbarAnimated";

import { Editor } from "@tiptap/react";

const cardWrapperVariants: Variants = {
  initial: {
    opacity: 0,
    scale: 0.98,
    height: 0,
    marginBottom: 0,
  },
  animate: {
    opacity: 1,
    scale: 1,
    height: "auto",
    transition: {
      height: { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
      opacity: { duration: 0.18, delay: 0.12, ease: [0.4, 0, 0.2, 1] },
      scale: { duration: 0.18, delay: 0.12, ease: [0.4, 0, 0.2, 1] },
    },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    height: 0,
    transition: {
      height: { duration: 0.18, ease: "easeIn", delay: 0.04 },
      opacity: { duration: 0.14, ease: "easeIn" },
      scale: { duration: 0.14, ease: "easeIn" },
    },
  },
};

export const TaskCardStatic = memo(
  ({
    task,
    editionMode = false,
    home = false,
    isOverlay = false,
    isReordering = false,
    isWidget = false,
  }: {
    task: TaskType;
    editionMode?: boolean;
    home?: boolean;
    isOverlay?: boolean;
    isReordering?: boolean;
    isWidget?: boolean;
  }) => {
    const [completed, setCompleted] = useState<boolean | null>(task.completed);
    const { editingTaskId, setEditingTaskId } = useTodoDataStore(
      useShallow((state) => ({
        editingTaskId: state.editingTaskId,
        setEditingTaskId: state.setEditingTaskId,
      })),
    );
    const isEditing = editingTaskId === task.task_id;

    const { list } = useTodoDataStore(
      useShallow((state) => ({
        list: state.lists.find((l) => l.list_id === task.list_id),
      })),
    );

    const { deleteTask } = useDeleteTask();
    const { updateTaskCompleted } = useUpdateTaskCompleted();
    const { updateTaskName } = useUpdateTaskName();
    const taskSort = useTodoDataStore((state) => state.taskSort);
    const animations = useUserPreferencesStore((state) => state.animations);
    const openSplitModal = useModalStore((s) => s.open);
    const isFocused = useFocusHighlightStore(
      (s) => s.target?.kind === "task" && s.target.id === task.task_id,
    );

    const cardRef = useRef<HTMLDivElement>(null);
    const textRef = useRef<HTMLElement>(null);

    const [inlineEditor, setInlineEditor] = useState<Editor | null>(null);
    const [inlineFocus, setInlineFocus] = useState(false);

    useEffect(() => {
      if (!cardRef.current) return;
      animate(cardRef.current, { opacity: 1 }, { duration: 0, delay: 0.05 });
    }, []);

    useEffect(() => {
      setCompleted(task.completed);
    }, [task.completed]);

    const handleUpdateStatus = useCallback(() => {
      const next = !completed;
      setCompleted(next);
      if (next) {
        playTaskCompletionSound();
      }
      if (!animations) {
        updateTaskCompleted(task.task_id, next);
        return;
      }
      const estimatedLines = Math.max(
        1,
        Math.ceil((textRef.current?.offsetHeight ?? 20) / 22),
      );
      const waveDuration = estimatedLines * 100 + 200;
      setTimeout(() => {
        updateTaskCompleted(task.task_id, next);

        if (isWidget && next) {
          const dashboardStore = useDashboardStore.getState();
          dashboardStore.setDashboardData({
            upcoming_tasks: dashboardStore.upcoming_tasks.filter(
              (t) => t.task_id !== task.task_id,
            ),
            due_today_tasks: dashboardStore.due_today_tasks.filter(
              (t) => t.task_id !== task.task_id,
            ),
          });
        }
      }, waveDuration);
    }, [completed, task.task_id, updateTaskCompleted, animations, isWidget]);

    const handleSaveInline = useCallback(
      async (
        html: string,
        newCompleted: boolean | null,
        targetDate: string | null,
      ) => {
        updateTaskName(task.task_id, html, newCompleted, targetDate);
        setEditingTaskId(null);
      },
      [task.task_id, updateTaskName, setEditingTaskId],
    );

    const handleDelete = useCallback(() => {
      if (animations && completed) {
        setTimeout(() => deleteTask(task.task_id), 150);
      } else {
        deleteTask(task.task_id);
      }
    }, [task.task_id, deleteTask, animations, completed]);

    const handleSplit = useCallback(() => {
      const allTasks = useTodoDataStore.getState().tasks;
      const listTasks = allTasks.filter((t) => t.list_id === task.list_id);
      const sorted = [...listTasks].sort((a, b) => {
        const ra = a.rank;
        const rb = b.rank;
        if (ra && rb) return ra > rb ? -1 : ra < rb ? 1 : 0;
        if (ra && !rb) return -1;
        if (!ra && rb) return 1;
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
      const idx = sorted.findIndex((t) => t.task_id === task.task_id);
      const prevTaskRank =
        idx >= 0 && idx < sorted.length - 1
          ? (sorted[idx + 1]?.rank ?? null)
          : null;
      openSplitModal({
        type: "splitTask",
        props: {
          taskContent: task.task_content,
          taskId: task.task_id,
          listId: task.list_id,
          taskRank: task.rank ?? null,
          prevTaskRank,
        },
      });
    }, [task, openSplitModal]);

    const canEditOrDelete = list?.role !== "reader";

    const configOptions = useMemo(
      () =>
        [
          {
            name: "Editar",
            icon: (
              <Edit
                style={{
                  width: "14px",
                  height: "auto",
                  stroke: "var(--text)",
                  strokeWidth: 2,
                }}
              />
            ),
            action: () => setEditingTaskId(task.task_id),
            enabled: canEditOrDelete && !isEditing,
          },
          {
            name: "Dividir",
            icon: (
              <SplitIcon
                style={{
                  width: "14px",
                  height: "auto",
                  stroke: "var(--text)",
                  strokeWidth: 2,
                }}
              />
            ),
            action: handleSplit,
            enabled: canEditOrDelete && task.completed !== null && !isEditing,
          },
          {
            name: "Eliminar",
            icon: (
              <DeleteIcon
                style={{
                  stroke: "var(--text)",
                  width: "14px",
                  height: "auto",
                  strokeWidth: 2,
                }}
              />
            ),
            variant: "critical" as const,
            action: handleDelete,
            enabled: canEditOrDelete && !isEditing,
          },
        ].filter((o) => o.enabled),
      [handleSplit, handleDelete, canEditOrDelete, task.completed, isEditing],
    );

    const isHtml = isHtmlContent(task.task_content);
    const displayContent = home
      ? isHtml
        ? task.task_content
        : task.task_content.slice(0, 200)
      : task.task_content;

    const {
      attributes,
      listeners,
      setNodeRef,
      transform,
      transition,
      isDragging,
    } = useSortable({
      id: task.task_id,
      disabled:
        !isReordering ||
        taskSort !== "default" ||
        editionMode ||
        home ||
        isOverlay ||
        isWidget ||
        !canEditOrDelete ||
        isEditing,
    });

    const style = useMemo<React.CSSProperties>(
      () => ({
        transform: `translate3d(${transform?.x || 0}px, ${transform?.y || 0}px, 0)`,
        transition,
        opacity: isDragging ? 0.3 : undefined,
        zIndex: isDragging ? 99 : 1,
        pointerEvents: isDragging ? "none" : "auto",
        width: "100%",
      }),
      [transform, transition, isDragging],
    );

    return (
      <div ref={setNodeRef} style={{ ...style, width: "100%" }}>
        <motion.div
          variants={!isOverlay ? cardWrapperVariants : undefined}
          initial={!isOverlay ? "initial" : undefined}
          animate={!isOverlay ? "animate" : undefined}
          exit={!isOverlay ? "exit" : undefined}
        >
          {isEditing ? (
            <InlineEditWrapper
              task={task}
              onSave={handleSaveInline}
              onCancel={() => setEditingTaskId(null)}
              onEditorReady={setInlineEditor}
              onFocusChange={setInlineFocus}
            />
          ) : (
            <div
              data-task-id={task.task_id}
              className={`${styles.cardContainer}${isFocused ? " alino-entity-focused" : ""}`}
              ref={cardRef as React.Ref<HTMLDivElement>}
              style={{
                backgroundColor: isWidget
                  ? "var(--background-over-container)"
                  : "var(--background-container)",
                borderRadius: isWidget ? "20px" : "15px",
              }}
            >
              {isReordering &&
              taskSort === "default" &&
              !home &&
              !editionMode &&
              canEditOrDelete ? (
                <div className={styles.dragDropContainer}>
                  <motion.div
                    key="drag-drop-icon"
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    {...attributes}
                    {...listeners}
                    className={styles.dragDropIcon}
                  >
                    <DragDropVerticalIcon
                      style={{
                        width: "16px",
                        height: "16px",
                        stroke: "var(--text)",
                        strokeWidth: 2,
                      }}
                    />
                  </motion.div>
                </div>
              ) : (
                <motion.div
                  key="checkbox-container"
                  className={styles.checkboxContainer}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {task.completed !== null ? (
                    <Checkbox
                      status={completed}
                      handleUpdateStatus={handleUpdateStatus}
                      ariaLabel="Marcar tarea como completada"
                    />
                  ) : (
                    <Note
                      style={{
                        width: "15px",
                        stroke: "var(--icon-colorv2)",
                        strokeWidth: "2",
                        opacity: "0.2",
                      }}
                    />
                  )}
                </motion.div>
              )}

              <div className={styles.textContainer}>
                {isHtml ? (
                  <div
                    ref={textRef as React.RefObject<HTMLDivElement>}
                    className={styles.text}
                    style={{ opacity: completed ? 0.3 : 1 }}
                    dangerouslySetInnerHTML={{ __html: displayContent }}
                  />
                ) : (
                  <p
                    ref={textRef as React.RefObject<HTMLParagraphElement>}
                    className={styles.text}
                    style={{ opacity: completed ? 0.3 : 1 }}
                  >
                    {linkifyWithIcon(displayContent)}
                  </p>
                )}
                <WavyStrikethrough
                  textRef={textRef as any}
                  completed={completed}
                />
              </div>

              <div className={styles.editingButtons}>
                <TimeLimitBox
                  target_date={task.target_date}
                  idScrollArea="task-section-scroll-area"
                  completed={completed}
                />
                {!isWidget ? (
                  <ConfigMenu
                    iconWidth="25px"
                    configOptions={configOptions}
                    idScrollArea="task-section-scroll-area"
                  />
                ) : (
                  <Link
                    href={`/alino-app/${task.list_id}`}
                    className={styles.navigateBtn}
                    onClick={(e) => {
                      if (isEditing) e.preventDefault();
                    }}
                  >
                    <ArrowLeft
                      style={{
                        width: "14px",
                        height: "14px",
                        stroke: "var(--text)",
                        strokeWidth: 2.5,
                        transform: "rotate(180deg)",
                        opacity: 0.4,
                      }}
                    />
                  </Link>
                )}
              </div>
            </div>
          )}
        </motion.div>
        {!isWidget && (
          <ToolbarAnimated editor={inlineEditor} focus={inlineFocus} />
        )}
      </div>
    );
  },
);
