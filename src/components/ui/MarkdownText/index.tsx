"use client";

import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import { useEntityNavigator } from "@/hooks/useEntityNavigator";
import {
  ArrowThin,
  Calendar,
  Check,
  FolderClosed,
  ListIcon,
  Note,
} from "@/components/ui/icons/icons";
import styles from "./MarkdownText.module.css";

interface Props {
  content: string;
}

interface StructuredTableData {
  columns: string[];
  rows: Array<Array<string | number | boolean | null>>;
}

interface StructuredEntityItem {
  kind: "task" | "list" | "folder";
  id: string;
  title: string;
  subtitle?: string | null;
  meta?: string | null;
  listId?: string | null;
  folderId?: string | null;
  completed?: boolean | null;
}

function parseStructuredTable(raw: string): StructuredTableData | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as { columns?: unknown; rows?: unknown };
    if (!Array.isArray(candidate.columns) || !Array.isArray(candidate.rows)) {
      return null;
    }
    const columns = candidate.columns.map((c) => String(c ?? ""));
    const rows = candidate.rows
      .filter((r): r is unknown[] => Array.isArray(r))
      .map((r) =>
        r.map((cell) => {
          if (
            typeof cell === "string" ||
            typeof cell === "number" ||
            typeof cell === "boolean" ||
            cell === null
          ) {
            return cell;
          }
          return String(cell ?? "");
        }),
      );
    if (columns.length === 0) return null;
    return { columns, rows };
  } catch {
    return null;
  }
}

function parseItemsBlock(raw: string): StructuredEntityItem[] | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const items: StructuredEntityItem[] = [];

    for (const entry of parsed) {
      if (typeof entry !== "object" || entry === null) continue;
      const obj = entry as Record<string, unknown>;
      const kind = obj.kind;
      const id = typeof obj.id === "string" ? obj.id.trim() : "";
      const title = typeof obj.title === "string" ? obj.title.trim() : "";

      if (
        (kind !== "task" && kind !== "list" && kind !== "folder") ||
        !id ||
        !title
      ) {
        continue;
      }

      items.push({
        kind,
        id,
        title,
        subtitle:
          typeof obj.subtitle === "string" && obj.subtitle.trim()
            ? obj.subtitle.trim()
            : null,
        meta:
          typeof obj.meta === "string" && obj.meta.trim()
            ? obj.meta.trim()
            : null,
        listId:
          typeof obj.listId === "string" && obj.listId.trim()
            ? obj.listId.trim()
            : typeof obj.list_id === "string" && obj.list_id.trim()
              ? obj.list_id.trim()
              : null,
        folderId:
          typeof obj.folderId === "string" && obj.folderId.trim()
            ? obj.folderId.trim()
            : typeof obj.folder_id === "string" && obj.folder_id.trim()
              ? obj.folder_id.trim()
              : null,
        completed:
          typeof obj.completed === "boolean" || obj.completed === null
            ? obj.completed
            : undefined,
      });
    }

    return items.length > 0 ? items : null;
  } catch {
    return null;
  }
}

function EntityIcon({ item }: { item: StructuredEntityItem }) {
  if (item.kind === "folder") {
    return (
      <span className={styles.entityIconBox}>
        <FolderClosed className={styles.entityIcon} />
      </span>
    );
  }
  if (item.kind === "list") {
    return (
      <span className={styles.entityIconBox}>
        <ListIcon
          style={{
            width: 15,
            height: 15,
            stroke: "currentColor",
            strokeWidth: 2,
          }}
        />
      </span>
    );
  }
  if (item.completed === null) {
    return (
      <span className={styles.entityIconBox}>
        <Note className={styles.entityIcon} />
      </span>
    );
  }
  return (
    <span
      className={`${styles.entityIconBox} ${item.completed ? styles.entityIconDone : ""}`}
    >
      <Check className={styles.entityIcon} />
    </span>
  );
}

export const MarkdownText = ({ content }: Props) => {
  const navigateToEntity = useEntityNavigator();

  const markdownComponents = useMemo(
    (): Components => ({
      h1: ({ children }) => (
        <h1 className={styles.taskHeadingH1}>{children}</h1>
      ),
      h2: ({ children }) => (
        <h2 className={styles.taskHeadingH2}>{children}</h2>
      ),
      h3: ({ children }) => (
        <h3 className={styles.taskHeadingH3}>{children}</h3>
      ),
      h4: ({ children }) => (
        <h4 className={styles.taskHeadingH4}>{children}</h4>
      ),
      h5: ({ children }) => (
        <h5 className={styles.taskHeadingH5}>{children}</h5>
      ),
      h6: ({ children }) => (
        <h6 className={styles.taskHeadingH6}>{children}</h6>
      ),

      p: ({ children }) => <p className={styles.taskParagraph}>{children}</p>,

      strong: ({ children }) => (
        <strong className={styles.taskBold}>{children}</strong>
      ),
      em: ({ children }) => <em className={styles.taskItalic}>{children}</em>,

      code: ({ children, inline, className }) => {
        if (!inline && className === "language-items") {
          const items = parseItemsBlock(String(children).trim());
          if (items) {
            return (
              <div className={styles.entityList}>
                {items.map((item) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    className={styles.entityCard}
                    onClick={() =>
                      navigateToEntity({
                        kind: item.kind,
                        id: item.id,
                        listId: item.listId,
                        folderId: item.folderId,
                      })
                    }
                  >
                    <EntityIcon item={item} />
                    <span className={styles.entityBody}>
                      <span
                        className={`${styles.entityTitle} ${item.completed === true ? styles.entityTitleDone : ""}`}
                      >
                        {item.title}
                      </span>
                      {(item.subtitle || item.meta) && (
                        <span className={styles.entitySubRow}>
                          {item.subtitle && (
                            <span className={styles.entitySubtitle}>
                              {item.subtitle}
                            </span>
                          )}
                          {item.meta && (
                            <span className={styles.entityMeta}>
                              <Calendar className={styles.entityMetaIcon} />
                              {item.meta}
                            </span>
                          )}
                        </span>
                      )}
                    </span>
                    <ArrowThin className={styles.entityChevron} />
                  </button>
                ))}
              </div>
            );
          }
        }

        if (!inline && className === "language-table") {
          const tableData = parseStructuredTable(String(children).trim());
          if (tableData) {
            return (
              <div className={styles.stackedTable}>
                {tableData.rows.map((row, rIdx) => (
                  <div key={rIdx} className={styles.stackedTableRow}>
                    {tableData.columns.map((col, cIdx) => {
                      const cellValue = row[cIdx];
                      if (
                        cellValue === null ||
                        cellValue === undefined ||
                        String(cellValue).trim() === ""
                      ) {
                        return null;
                      }
                      return (
                        <div
                          key={cIdx}
                          className={
                            cIdx === 0
                              ? styles.stackedTablePrimary
                              : styles.stackedTableField
                          }
                        >
                          {cIdx > 0 && (
                            <span className={styles.stackedTableLabel}>
                              {col}
                            </span>
                          )}
                          <span className={styles.stackedTableValue}>
                            {String(cellValue)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            );
          }
        }

        return (
          <code className={inline ? styles.taskInlineCode : styles.taskCodeBlock}>
            {children}
          </code>
        );
      },
      pre: ({ children }) => (
        <div className={styles.taskPreWrapper}>{children}</div>
      ),

      ul: ({ children }) => (
        <ul className={styles.taskUnorderedList}>{children}</ul>
      ),
      ol: ({ children }) => (
        <ol className={styles.taskOrderedList}>{children}</ol>
      ),
      li: ({ children }) => <li className={styles.taskListItem}>{children}</li>,

      a: ({ href, children }) => {
        const safeHref =
          typeof href === "string" &&
          /^(https?:\/\/|mailto:|\/)/i.test(href.trim())
            ? href
            : undefined;
        return (
          <a
            href={safeHref}
            className={styles.taskLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            {children}
          </a>
        );
      },

      blockquote: ({ children }) => (
        <blockquote className={styles.taskBlockquote}>{children}</blockquote>
      ),

      hr: () => <hr className={styles.taskHorizontalRule} />,

      table: ({ children }) => (
        <div className={styles.taskTableContainer}>
          <table className={styles.taskTable}>{children}</table>
        </div>
      ),
      thead: ({ children }) => (
        <thead className={styles.taskTableHead}>{children}</thead>
      ),
      tbody: ({ children }) => (
        <tbody className={styles.taskTableBody}>{children}</tbody>
      ),
      tr: ({ children }) => <tr className={styles.taskTableRow}>{children}</tr>,
      th: ({ children }) => (
        <th className={styles.taskTableHeader}>{children}</th>
      ),
      td: ({ children }) => (
        <td className={styles.taskTableCell}>{children}</td>
      ),

      img: ({ src, alt }) => (
        <img src={src} alt={alt} className={styles.taskImage} loading="lazy" />
      ),
    }),
    [navigateToEntity],
  );

  const sanitizedContent = useMemo(
    () =>
      content
        .replace(/\n?\s*\[actions:\s*[^\]]*\]/gi, "")
        .replace(/\n?\s*<!--\s*tool_history:\s*.*?-->/gi, "")
        .trim(),
    [content],
  );

  return (
    <div className={styles.markdownContent}>
      <ReactMarkdown
        components={markdownComponents}
        skipHtml={true}
        linkTarget="_blank"
      >
        {sanitizedContent}
      </ReactMarkdown>
    </div>
  );
};
