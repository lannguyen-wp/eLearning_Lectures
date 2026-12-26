import { useState, type ReactNode } from "react";
import { getLectureMediaUrl } from "../config/assets";

export interface SectionTitleProps {
  module: string;
  title: string;
}

export function SectionTitle(_props: SectionTitleProps) {
  return null;
}

export interface GridSlideProps {
  id: string;
  outlineTitle: string;
  columns: number;
  rows: number;
  insetX?: number;
  columnGap?: number;
  children?: ReactNode;
}

export function GridSlide({ children }: GridSlideProps) {
  return <>{children}</>;
}

export interface GridItemProps {
  column: number;
  row: number;
  columnSpan: number;
  rowSpan: number;
  className?: string;
  marker?: string;
  bulletStyle?: "disc" | "circle";
  children?: ReactNode;
}

export function GridItem({
  column,
  row,
  columnSpan,
  rowSpan,
  className,
  marker,
  bulletStyle = "disc",
  children,
}: GridItemProps) {
  return (
    <div
      className={`grid-slide-item flex min-w-0 items-start gap-3 text-[#003A5F] ${className ?? ""}`}
      style={{
        gridColumn: `${column} / span ${columnSpan}`,
        gridRow: `${row} / span ${rowSpan}`,
      }}
    >
      {marker ? (
        <span aria-hidden="true" className="shrink-0">
          {marker}
        </span>
      ) : null}
      <div
        className={`grid-item-content mdx-content min-w-0 ${
          bulletStyle === "circle" ? "grid-item-circle-bullets" : ""
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function Callout({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <aside className="slide-grid-callout rounded-xl border-l-4 border-blue-300 bg-blue-50 p-4 text-blue-950">
      <h4 className="mb-1 text-sm font-bold">{title}</h4>
      <div className="mdx-content text-sm leading-6">{children}</div>
    </aside>
  );
}

export function ContentPanel({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className="content-panel">
      <h3 className="content-panel-title">{title}</h3>
      <div className="content-panel-body">{children}</div>
    </section>
  );
}

export function FeaturePanel({ children }: { children?: ReactNode }) {
  return <div className="feature-panel">{children}</div>;
}

export interface FlipCardProps {
  front: string;
  back: string;
  frontAlt?: string;
  backAlt?: string;
}

export function FlipCard({ front, back, frontAlt, backAlt }: FlipCardProps) {
  const [flipped, setFlipped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const isFlipped = hovered || flipped;
  const content = isFlipped ? back : front;
  const isImage = isFlipCardImage(content);
  const alt = isFlipped ? backAlt : frontAlt;
  const frontLabel = isFlipCardImage(front)
    ? frontAlt ?? getFlipCardImageAlt(front)
    : front.replace(/\*{1,2}/g, "").trim();

  return (
    <button
      type="button"
      aria-expanded={isFlipped}
      aria-label={
        isFlipped
          ? `Flip to front of ${frontLabel}`
          : `Flip to back of ${frontLabel}`
      }
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(false);
      }}
      onClick={() => {
        if (!hovered) setFlipped((previous) => !previous);
      }}
      className={`grid-slide-flip-card h-full w-full overflow-hidden rounded-xl border border-slate-200 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
        isImage
          ? "grid-slide-image-card bg-white p-0"
          : "grid-slide-text-card bg-white p-4"
      }`}
    >
      {isImage ? (
        <img
          className="block h-full w-full object-cover"
          src={resolveFlipCardImageUrl(content)}
          alt={alt ?? getFlipCardImageAlt(content)}
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center">
          <span className="flip-card-text-description">
            {renderFlipCardText(content)}
          </span>
        </div>
      )}
    </button>
  );
}

type ContentSwitcherOption =
  | { label: string; type: "image"; src: string; alt: string }
  | { label: string; type: "text"; text: string };

export function ContentSwitcher({
  options,
  instruction,
  label,
}: {
  options: ContentSwitcherOption[];
  instruction?: string;
  label: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = options[selectedIndex];
  if (!selected) {
    throw new Error("ContentSwitcher must have at least one option.");
  }

  return (
    <div className="content-switcher">
      {instruction ? (
        <p className="slide-activity-instruction">{instruction}</p>
      ) : null}
      {selected.type === "image" ? (
        <img className="content-switcher-image" src={selected.src} alt={selected.alt} />
      ) : (
        <div className="content-switcher-text">{selected.text}</div>
      )}
      <div className="slide-option-toolbar" role="group" aria-label={label}>
        {options.map((option, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={index === selectedIndex}
            onClick={() => setSelectedIndex(index)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function isFlipCardImage(content: string): boolean {
  return /\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(content);
}

function resolveFlipCardImageUrl(src: string): string {
  return getLectureMediaUrl(
    "geog4553",
    "lec03",
    "images",
    src.replace(/^images\//i, "")
  );
}

function getFlipCardImageAlt(src: string): string {
  const fileName = src.split("/").pop()?.replace(/\.[^.]+$/, "") ?? "Card image";
  return fileName.replace(/[-_]+/g, " ");
}

function renderFlipCardText(content: string): ReactNode[] {
  return content.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

export const lectureMdxComponents = {
  Callout,
  ContentPanel,
  ContentSwitcher,
  FeaturePanel,
  FlipCard,
  GridItem,
  GridSlide,
  SectionTitle,
};
