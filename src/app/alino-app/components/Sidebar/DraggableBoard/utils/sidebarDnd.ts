import { setCustomNativeDragPreview } from "@atlaskit/pragmatic-drag-and-drop/element/set-custom-native-drag-preview";

export type SidebarDropEdge = "top" | "bottom" | "inside";

export interface SidebarDragData {
  kind: "list" | "folder";
  id: string;
  parentFolderId: string | null;
}

export interface SidebarDropTargetData {
  kind: "list" | "folder" | "root-end";
  id: string;
  parentFolderId: string | null;
  edge: SidebarDropEdge;
}

export function isSidebarDragData(
  data: Record<string, unknown>,
): data is Record<string, unknown> & SidebarDragData {
  return (
    (data.kind === "list" || data.kind === "folder") &&
    typeof data.id === "string" &&
    (data.parentFolderId === null || typeof data.parentFolderId === "string")
  );
}

export function isSidebarDropTargetData(
  data: Record<string, unknown>,
): data is Record<string, unknown> & SidebarDropTargetData {
  return (
    (data.kind === "list" || data.kind === "folder" || data.kind === "root-end") &&
    typeof data.id === "string" &&
    (data.parentFolderId === null || typeof data.parentFolderId === "string") &&
    (data.edge === "top" || data.edge === "bottom" || data.edge === "inside")
  );
}

export function computeSidebarDropEdge(
  clientY: number,
  rect: DOMRect,
  allowInside: boolean,
): SidebarDropEdge {
  const height = Math.max(rect.height, 1);
  const relativeY = clientY - rect.top;
  const ratio = relativeY / height;

  if (allowInside) {
    if (ratio < 0.28) return "top";
    if (ratio > 0.72) return "bottom";
    return "inside";
  }

  return ratio < 0.5 ? "top" : "bottom";
}

function extractPreviewIcon(
  sourceElement: HTMLElement,
  accent: string,
  compact: boolean,
): HTMLElement {
  const wrapper = document.createElement("span");
  wrapper.style.display = "inline-flex";
  wrapper.style.alignItems = "center";
  wrapper.style.justifyContent = "center";
  wrapper.style.width = compact ? "22px" : "20px";
  wrapper.style.height = compact ? "22px" : "20px";
  wrapper.style.flexShrink = "0";

  const emojiHost = sourceElement.querySelector("em-emoji");
  if (emojiHost) {
    const inner = emojiHost.shadowRoot?.querySelector("img, span");
    if (inner) {
      const clonedEmoji = inner.cloneNode(true) as HTMLElement;
      clonedEmoji.style.width = compact ? "18px" : "16px";
      clonedEmoji.style.height = compact ? "18px" : "16px";
      clonedEmoji.style.fontSize = compact ? "18px" : "16px";
      clonedEmoji.style.lineHeight = "1";
      clonedEmoji.style.display = "inline-flex";
      clonedEmoji.style.alignItems = "center";
      clonedEmoji.style.justifyContent = "center";
      wrapper.appendChild(clonedEmoji);
      return wrapper;
    }
    const textEmoji = emojiHost.textContent?.trim();
    if (textEmoji) {
      wrapper.textContent = textEmoji;
      wrapper.style.fontSize = compact ? "18px" : "16px";
      wrapper.style.lineHeight = "1";
      return wrapper;
    }
  }

  const svg = sourceElement.querySelector("svg");
  if (svg) {
    const clonedSvg = svg.cloneNode(true) as SVGElement;
    const computed = getComputedStyle(svg);
    const hasFill = computed.fill && computed.fill !== "none";
    const isFolderSvg = !hasFill;

    clonedSvg.style.width = isFolderSvg ? "18px" : "12px";
    clonedSvg.style.height = isFolderSvg ? "18px" : "12px";
    clonedSvg.style.flexShrink = "0";
    if (isFolderSvg) {
      clonedSvg.style.fill = "none";
      clonedSvg.style.stroke = accent;
      clonedSvg.style.strokeWidth = "2";
    } else {
      clonedSvg.style.fill = accent;
    }
    wrapper.appendChild(clonedSvg);
    return wrapper;
  }

  const dot = document.createElement("span");
  dot.style.width = compact ? "12px" : "10px";
  dot.style.height = compact ? "12px" : "10px";
  dot.style.borderRadius = "50%";
  dot.style.backgroundColor = accent;
  wrapper.appendChild(dot);
  return wrapper;
}

export function generateCleanDragPreview(args: {
  sourceElement: HTMLElement;
  nativeSetDragImage: DataTransfer["setDragImage"] | null;
  label: string;
  accentColor: string | null;
  count?: number;
  compact?: boolean;
}): void {
  const {
    sourceElement,
    nativeSetDragImage,
    label,
    accentColor,
    count,
    compact = false,
  } = args;
  const sourceRect = sourceElement.getBoundingClientRect();
  const height = 45;
  const width = compact ? height : Math.max(Math.round(sourceRect.width), 160);
  const shadowPadding = 24;

  setCustomNativeDragPreview({
    nativeSetDragImage,
    getOffset: () => ({
      x: Math.round(width / 2) + shadowPadding,
      y: Math.round(height / 2) + shadowPadding,
    }),
    render({ container }) {
      container.style.background = "transparent";
      container.style.padding = `${shadowPadding}px`;
      container.style.pointerEvents = "none";

      const rootStyles = getComputedStyle(document.documentElement);
      const bg =
        rootStyles.getPropertyValue("--background-container").trim() ||
        "rgb(44, 47, 53)";
      const border =
        rootStyles.getPropertyValue("--border-container-color").trim() ||
        "rgb(60, 63, 69)";
      const text =
        rootStyles.getPropertyValue("--text").trim() || "rgb(255, 255, 255)";
      const badgeBg =
        rootStyles.getPropertyValue("--background-over-container").trim() ||
        "rgba(255, 255, 255, 0.08)";
      const muted =
        rootStyles.getPropertyValue("--placeholder-text-color").trim() ||
        "rgb(142, 142, 142)";
      const accent =
        accentColor?.trim() ||
        rootStyles.getPropertyValue("--alino-primary-color").trim() ||
        "#87189d";

      const card = document.createElement("div");
      card.style.display = "flex";
      card.style.alignItems = "center";
      card.style.justifyContent = compact ? "center" : "space-between";
      card.style.gap = compact ? "0" : "10px";
      card.style.width = `${width}px`;
      card.style.height = `${height}px`;
      card.style.padding = compact ? "0" : "0 12px";
      card.style.boxSizing = "border-box";
      card.style.borderRadius = "15px";
      card.style.backgroundColor = bg;
      card.style.border = `1px solid ${border}`;
      card.style.color = text;
      card.style.fontFamily = "Inter, system-ui, -apple-system, sans-serif";
      card.style.fontSize = "14px";
      card.style.fontWeight = "500";
      card.style.boxShadow =
        "0 6px 18px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.1)";
      card.style.pointerEvents = "none";

      const iconEl = extractPreviewIcon(sourceElement, accent, compact);

      if (compact) {
        card.appendChild(iconEl);
        container.appendChild(card);
        return;
      }

      const left = document.createElement("div");
      left.style.display = "flex";
      left.style.alignItems = "center";
      left.style.gap = "10px";
      left.style.minWidth = "0";
      left.style.flex = "1";

      const title = document.createElement("span");
      title.textContent = label;
      title.style.overflow = "hidden";
      title.style.textOverflow = "ellipsis";
      title.style.whiteSpace = "nowrap";

      left.appendChild(iconEl);
      left.appendChild(title);
      card.appendChild(left);

      if (typeof count === "number") {
        const badge = document.createElement("span");
        badge.textContent = String(count);
        badge.style.display = "inline-flex";
        badge.style.alignItems = "center";
        badge.style.justifyContent = "center";
        badge.style.minWidth = "22px";
        badge.style.height = "22px";
        badge.style.padding = "0 6px";
        badge.style.borderRadius = "8px";
        badge.style.backgroundColor = badgeBg;
        badge.style.color = muted;
        badge.style.fontSize = "12px";
        badge.style.fontWeight = "600";
        badge.style.flexShrink = "0";
        card.appendChild(badge);
      }

      container.appendChild(card);
    },
  });
}
