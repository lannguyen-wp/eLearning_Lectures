import { useState, type ReactNode } from "react";
import { H5PCard } from "./H5PCard";
import { H5PNeighborhood } from "./H5PNeighborhood";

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

export const lectureMdxComponents = {
  Callout,
  ContentPanel,
  ContentSwitcher,
  FeaturePanel,
  H5PCard,
  H5PNeighborhood,
  GridItem,
  GridSlide,
  SectionTitle,
};
