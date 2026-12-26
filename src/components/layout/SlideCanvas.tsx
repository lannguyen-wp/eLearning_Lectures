import type { CSSProperties } from "react";
import type { LectureSlide } from "../../engine/courseCatalog";
import type { GridGuideSettings } from "./GridGuideControls";

export function SlideCanvas({
  slide,
  gridGuide,
  showItemBorders = false,
}: {
  slide: LectureSlide;
  gridGuide?: GridGuideSettings | null;
  showItemBorders?: boolean;
}) {
  const gridStyle = {
    gridTemplateColumns: `repeat(${slide.grid.columns}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${slide.grid.rows}, minmax(0, 1fr))`,
    paddingInline: `${slide.grid.insetX ?? 0}%`,
    columnGap: `${slide.grid.columnGap ?? 0}%`,
    ...(gridGuide
      ? {
          backgroundImage:
            "linear-gradient(to right, rgba(0, 58, 95, 0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 58, 95, 0.13) 1px, transparent 1px), linear-gradient(to right, transparent calc(100% - 1px), rgba(0, 58, 95, 0.13) calc(100% - 1px)), linear-gradient(to bottom, transparent calc(100% - 1px), rgba(0, 58, 95, 0.13) calc(100% - 1px))",
          backgroundSize: `${100 / gridGuide.columns}% 100%, 100% ${100 / gridGuide.rows}%, 100% 100%, 100% 100%`,
          backgroundRepeat: "repeat",
          backgroundOrigin: "content-box",
          backgroundClip: "content-box",
        }
      : {}),
  };
  const canvasStyle: CSSProperties = { containerType: "inline-size" };
  const gridGuideStyle: CSSProperties | undefined = gridGuide
    ? {
        left: `${slide.grid.insetX ?? 0}%`,
        right: `${slide.grid.insetX ?? 0}%`,
      }
    : undefined;
  const columnLabelInterval = 3;
  const rowLabelInterval = 5;

  return (
    <div className="min-w-0 space-y-4">
      <article
        aria-labelledby={`slide-${slide.id}-title`}
        data-slide-id={slide.id}
        className={`grid-slide-canvas relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${
          showItemBorders ? "grid-slide-show-item-borders" : ""
        }`}
        style={canvasStyle}
      >
        <h2 id={`slide-${slide.id}-title`} className="sr-only">
          {slide.heading ?? slide.title}
        </h2>
        <div className="relative h-full min-h-0">
          <div
            className="grid h-full min-h-0 gap-0 overflow-y-auto overscroll-contain"
            style={gridStyle}
          >
            {slide.content ?? null}
          </div>
          {gridGuide ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 z-10"
              style={gridGuideStyle}
            >
              {Array.from({ length: gridGuide.columns }, (_, index) =>
                shouldShowGuideLabel(
                  index,
                  gridGuide.columns,
                  columnLabelInterval
                ) ? (
                  <span
                    key={`column-${index}`}
                    className="grid-guide-label -translate-x-1/2"
                    style={{
                      left: `${Math.min(98, ((index + 0.5) / gridGuide.columns) * 100)}%`,
                      top: "2px",
                    }}
                  >
                    {index + 1}
                  </span>
                ) : null
              )}
              {Array.from({ length: gridGuide.rows }, (_, index) =>
                shouldShowGuideLabel(
                  index,
                  gridGuide.rows,
                  rowLabelInterval
                ) ? (
                  <span
                    key={`row-${index}`}
                    className="grid-guide-label -translate-y-1/2"
                    style={{
                      left: "2px",
                      top: `${Math.max(1, Math.min(99, ((index + 0.5) / gridGuide.rows) * 100))}%`,
                    }}
                  >
                    {index + 1}
                  </span>
                ) : null
              )}
            </div>
          ) : null}
        </div>
      </article>

      {slide.narration ? (
        <details className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm">
          <summary className="cursor-pointer font-semibold text-slate-800">
            Read narration
          </summary>
          <p className="mt-3 whitespace-pre-line leading-6">{slide.narration}</p>
        </details>
      ) : null}
    </div>
  );
}

function shouldShowGuideLabel(
  index: number,
  count: number,
  interval: number
): boolean {
  return index === 0 || index === count - 1 || (index + 1) % interval === 0;
}
