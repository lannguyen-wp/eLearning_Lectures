import { useState, type ReactNode } from "react";
import { getLectureMediaUrl } from "../config/assets";
import "../components/css/style-legacy.css";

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
