import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LectureOutline } from "../components/layout/LectureOutline";
import {
  GridGuideControls,
  type GridGuideSettings,
} from "../components/layout/GridGuideControls";
import { SlideCanvas } from "../components/layout/SlideCanvas";
import { SiteFooter, SiteHeader } from "../components/layout/SiteHeaderFooter";
import { Transcript } from "../components/layout/Transcript";
import {
  getCourses,
  type CourseSummary,
  type LectureSummary,
} from "../engine/courseCatalog";
import {
  getUserProgress,
  saveUserProgress,
  type UserLectureProgress,
  type UserRole,
} from "../engine/userData";
import { useLecturePlayer } from "../engine/useLecturePlayer";

const DEFAULT_COURSE_TITLE =
  "GEOG4453 - Advanced Spatial Analysis and GIS";

interface LecturePageProps {
  signedInEmail: string;
  userRole: UserRole;
  onSignOut: () => void;
  sessionError?: string | null;
}

interface LecturePageData {
  courses: CourseSummary[];
  progress: UserLectureProgress[];
}

export function LecturePage({
  signedInEmail,
  userRole,
  onSignOut,
  sessionError,
}: LecturePageProps) {
  const { lectureId } = useParams();
  const navigate = useNavigate();
  const [pageData, setPageData] = useState<LecturePageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadLectureData() {
      try {
        setIsLoading(true);
        setError(null);
        const courses = await getCourses();
        const progress = await getUserProgress(signedInEmail);
        if (!cancelled) setPageData({ courses, progress });
      } catch (err: unknown) {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load lecture data."
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadLectureData();
    return () => {
      cancelled = true;
    };
  }, [signedInEmail]);

  const course = pageData?.courses.find(({ lectures }) =>
    lectures.some((lecture) => lecture.id === lectureId)
  );
  const lecture: LectureSummary | undefined = course?.lectures.find(
    (item) => item.id === lectureId
  );
  const progress = pageData?.progress.find(
    (item) => item.lectureId === lectureId
  );
  const lastSlideIndex = Math.max((lecture?.slides.length ?? 0) - 1, 0);
  const startIndex =
    progress?.status === "completed"
      ? 0
      : Math.max((progress?.currentSlide ?? 1) - 1, 0);
  const defaultUnlockedIndex =
    progress?.status === "completed"
      ? lastSlideIndex
      : Math.max(startIndex, (progress?.currentSlide ?? 1) - 1);
  const unlockedThroughIndex = Math.min(
    Math.max(defaultUnlockedIndex, startIndex, 0),
    lastSlideIndex
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7f9] text-slate-900 antialiased">
      <SiteHeader
        courseTitle={course?.title ?? DEFAULT_COURSE_TITLE}
        signedInEmail={signedInEmail}
        onSignOut={onSignOut}
      />
      <main className="flex min-h-[calc(100vh-9rem)] flex-1 flex-col">
        {sessionError ? (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {sessionError}
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        ) : isLoading ? (
          <p role="status" className="m-4 text-sm text-slate-600">
            Loading lecture...
          </p>
        ) : !lecture ? (
          <div className="m-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">Lecture not found</h2>
            <p className="mt-1 text-sm text-slate-600">
              This lecture is not available in the course catalog.
            </p>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="mt-4 rounded-lg bg-[#083754] px-4 py-2 text-sm font-semibold text-white hover:bg-[#05263b]"
            >
              Back to Dashboard
            </button>
          </div>
        ) : lecture.slides.length === 0 ? (
          <div className="m-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">{lecture.title}</h2>
            <p className="mt-1 text-sm text-slate-600">
              Lecture content is not available yet.
            </p>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="mt-4 rounded-lg bg-[#083754] px-4 py-2 text-sm font-semibold text-white hover:bg-[#05263b]"
            >
              Back to Dashboard
            </button>
          </div>
        ) : (
          <LectureWorkspace
            key={lecture.id}
            lecture={lecture}
            signedInEmail={signedInEmail}
            userRole={userRole}
            startIndex={startIndex}
            unlockedThroughIndex={unlockedThroughIndex}
            onExit={() => navigate("/dashboard")}
          />
        )}
      </main>
      <div className="mt-4">
        <SiteFooter />
      </div>
    </div>
  );
}

interface LectureWorkspaceProps {
  lecture: LectureSummary;
  signedInEmail: string;
  userRole: UserRole;
  startIndex: number;
  unlockedThroughIndex: number;
  onExit: () => void;
}

function LectureWorkspace({
  lecture,
  signedInEmail,
  userRole,
  startIndex,
  unlockedThroughIndex,
  onExit,
}: LectureWorkspaceProps) {
  const [progressError, setProgressError] = useState<string | null>(null);
  const [gridGuide, setGridGuide] = useState<GridGuideSettings | null>(
    userRole === "developer" ? { columns: 24, rows: 50 } : null
  );
  const [showGridItemBorders, setShowGridItemBorders] = useState(
    userRole === "developer"
  );
  const {
    currentIndex,
    currentSlide,
    furthestUnlockedIndex,
    goToNextSlide,
    goToSlide,
    isOutlineOpen,
    progressPercent,
    slideNumber,
    toggleOutline,
    totalSlides,
  } = useLecturePlayer({ lecture, startIndex, unlockedThroughIndex });

  async function handleNextSlide() {
    if (currentIndex >= totalSlides - 1) return;

    goToNextSlide();
    setProgressError(null);
    try {
      await saveUserProgress(
        signedInEmail,
        lecture.id,
        currentIndex + 2
      );
    } catch (err: unknown) {
      setProgressError(
        err instanceof Error ? err.message : "Failed to save slide progress."
      );
    }
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <header className="z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-12 w-full flex-wrap items-center gap-2 px-4 py-2">
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-expanded={isOutlineOpen}
              aria-controls="lecture-outline"
              onClick={toggleOutline}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <svg
                aria-hidden="true"
                className="h-3.5 w-3.5"
                viewBox="0 0 16 16"
                fill="none"
              >
                <path
                  d="M2.5 4h11M2.5 8h11M2.5 12h11"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.5"
                />
              </svg>
              Outline
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <span aria-hidden="true">← </span>
              Back to Dashboard
            </button>
          </div>
          <h1 className="min-w-0 flex-1 truncate px-1 text-sm font-semibold text-slate-900">
            {lecture.title}
          </h1>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[18%_minmax(0,1fr)_24%]">
        <LectureOutline
          slides={lecture.slides}
          currentIndex={currentIndex}
          furthestUnlockedIndex={furthestUnlockedIndex}
          isOpen={isOutlineOpen}
          onSelectSlide={goToSlide}
        />

        <section
          aria-label="Slide navigation and canvas"
          className="min-h-0 min-w-0 overflow-y-auto"
        >
          <div className="flex flex-col gap-4">
            <nav
              aria-label="Slide navigation"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
            >
              <button
                type="button"
                disabled={totalSlides === 0 || currentIndex === 0}
                onClick={() => goToSlide(currentIndex - 1)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-sm"
              >
                <span aria-hidden="true">← </span>
                Previous Slide
              </button>
              {totalSlides > 0 ? (
                <span className="text-center text-xs text-slate-500">
                  Slide {slideNumber} of {totalSlides} ({progressPercent}%)
                </span>
              ) : null}
              <button
                type="button"
                disabled={
                  totalSlides === 0 || currentIndex >= totalSlides - 1
                }
                onClick={() => void handleNextSlide()}
                className="rounded-lg bg-[#003A5F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#05263b] disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-sm"
              >
                Next Slide
                <span aria-hidden="true"> →</span>
              </button>
            </nav>
            {progressError ? (
              <p
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
              >
                Slide progress was not saved: {progressError}
              </p>
            ) : null}

            {currentSlide ? (
              <SlideCanvas
                slide={currentSlide}
                gridGuide={gridGuide}
                showItemBorders={showGridItemBorders}
              />
            ) : (
              <div
                role="region"
                aria-label="Empty slide canvas"
                className="aspect-[16/9] rounded-2xl border border-slate-200 bg-white shadow-sm"
              />
            )}
          </div>
        </section>

        <Transcript content={currentSlide?.transcript}>
          {userRole === "developer" ? (
            <GridGuideControls
              onGuideChange={setGridGuide}
              onItemBordersChange={setShowGridItemBorders}
            />
          ) : null}
        </Transcript>
      </div>
    </section>
  );
}

