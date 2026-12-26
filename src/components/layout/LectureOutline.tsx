import type { LectureSlide } from "../../engine/courseCatalog";

interface LectureOutlineProps {
  slides: LectureSlide[];
  currentIndex: number;
  furthestUnlockedIndex: number;
  isOpen: boolean;
  onSelectSlide: (index: number) => void;
}

interface LectureOutlineEntry {
  title: string;
  slides: Array<{ slide: LectureSlide; index: number }>;
}

interface LectureOutlineGroup {
  section?: string;
  entries: LectureOutlineEntry[];
}

export function LectureOutline({
  slides,
  currentIndex,
  furthestUnlockedIndex,
  isOpen,
  onSelectSlide,
}: LectureOutlineProps) {
  const groups = groupSlidesBySection(slides);

  function renderSlide(entry: LectureOutlineEntry) {
    const firstSlide = entry.slides[0];
    const isCurrent = entry.slides.some(({ index }) => index === currentIndex);
    const isLocked = firstSlide.index > furthestUnlockedIndex;
    const countLabel =
      entry.slides.length > 1 ? ` (×${entry.slides.length})` : "";

    return (
      <li key={firstSlide.slide.id}>
        <button
          type="button"
          disabled={isLocked}
          aria-current={isCurrent ? "step" : undefined}
          onClick={() => onSelectSlide(firstSlide.index)}
          className={`flex w-full items-start justify-between gap-2 rounded-lg border-l-2 px-2.5 py-1 text-left text-sm leading-5 transition ${
            isCurrent
              ? "border-[#003A5F] bg-slate-50 font-medium text-slate-900"
              : isLocked
                ? "border-transparent text-slate-400"
                : "border-transparent text-slate-700 hover:bg-slate-50"
          } disabled:cursor-not-allowed`}
        >
          <span>
            {entry.title}
            {countLabel}
          </span>
          {isCurrent ? (
            <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700">
              Current
            </span>
          ) : isLocked ? (
            <LockIcon />
          ) : null}
        </button>
      </li>
    );
  }

  return (
    <aside
      id="lecture-outline"
      aria-hidden={!isOpen}
      className={`max-h-[240px] min-h-0 min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:h-full lg:max-h-[calc(100vh-10rem)] ${
        isOpen ? "visible" : "invisible"
      }`}
    >
      <div className="max-h-[240px] overflow-y-auto px-3 py-5 lg:h-full lg:max-h-[calc(100vh-10rem)]">
        <p className="mb-3 px-1 text-sm font-bold text-slate-700">
          Lecture Outline
        </p>
        <nav aria-label="Lecture outline">
          <ol className="space-y-0.5">
            {groups.map((group) =>
              group.section ? (
                <li key={group.entries[0].slides[0].slide.id}>
                  <details open>
                    <summary className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700">
                      {group.section}
                    </summary>
                    <ol className="ml-2 mt-0.5 space-y-0 pl-1">
                      {group.entries.map(renderSlide)}
                    </ol>
                  </details>
                </li>
              ) : (
                group.entries.map(renderSlide)
              )
            )}
          </ol>
        </nav>
      </div>
    </aside>
  );
}

function groupSlidesBySection(slides: LectureSlide[]): LectureOutlineGroup[] {
  const groups: LectureOutlineGroup[] = [];

  slides.forEach((slide, index) => {
    let group = groups[groups.length - 1];
    if (!slide.section || group?.section !== slide.section) {
      group = { section: slide.section, entries: [] };
      groups.push(group);
    }

    const lastEntry = group.entries[group.entries.length - 1];
    const outlineTitle = slide.outlineTitle ?? slide.title;
    if (lastEntry?.title === outlineTitle) {
      lastEntry.slides.push({ slide, index });
      return;
    }

    group.entries.push({
      title: outlineTitle,
      slides: [{ slide, index }],
    });
  });

  return groups;
}

function LockIcon() {
  return (
    <svg
      aria-label="Locked"
      className="mt-0.5 h-3.5 w-3.5 shrink-0"
      viewBox="0 0 16 16"
      fill="none"
    >
      <rect
        x="3.5"
        y="7"
        width="9"
        height="7"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.2"
      />
    </svg>
  );
}
