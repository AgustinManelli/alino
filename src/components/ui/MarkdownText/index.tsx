import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import styles from "./MarkdownText.module.css";

interface Props {
  content: string;
}

interface StructuredTableData {
  columns: string[];
  rows: Array<Array<string | number | boolean | null>>;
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

export const MarkdownText = ({ content }: Props) => {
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
        if (!inline && className === "language-table") {
          const tableData = parseStructuredTable(String(children).trim());
          if (tableData) {
            return (
              <div className={styles.taskTableContainer}>
                <table className={styles.taskTable}>
                  <thead className={styles.taskTableHead}>
                    <tr className={styles.taskTableRow}>
                      {tableData.columns.map((col, idx) => (
                        <th key={idx} className={styles.taskTableHeader}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={styles.taskTableBody}>
                    {tableData.rows.map((row, rIdx) => (
                      <tr key={rIdx} className={styles.taskTableRow}>
                        {tableData.columns.map((_, cIdx) => (
                          <td key={cIdx} className={styles.taskTableCell}>
                            {row[cIdx] ?? ""}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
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
        <pre className={styles.taskPreBlock}>{children}</pre>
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
    [],
  );

  return (
    <ReactMarkdown
      components={markdownComponents}
      skipHtml={true}
      linkTarget="_blank"
    >
      {content}
    </ReactMarkdown>
  );
};
