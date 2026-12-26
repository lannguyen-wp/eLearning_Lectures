import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SiteFooter, SiteHeader } from "../components/layout/SiteHeaderFooter";
import { getCourses, type CourseSummary } from "../engine/courseCatalog";
import {
  getUserProgress,
  type UserLectureProgress,
} from "../engine/userData";

const DEFAULT_COURSE_TITLE =
  "GEOG4453 - Advanced Spatial Analysis and GIS";

interface DashboardPageProps {
  signedInEmail: string;
  onSignOut: () => void;
  sessionError?: string | null;
}

type LectureProgressMap = Record<string, UserLectureProgress>;

function progressMapKey(courseId: string, lectureId: string): string {
  return `${courseId}:${lectureId}`;
}

export function DashboardPage({
  signedInEmail,
  onSignOut,
  sessionError,
}: DashboardPageProps) {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [progressMap, setProgressMap] = useState<LectureProgressMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function loadDashboardData() {
      try {
        setIsLoading(true);
        setError(null);
        const catalogCourses = await getCourses();
        const userProgress = await getUserProgress(signedInEmail);
        const entries = userProgress.map(
          (progress) =>
            [
              progressMapKey(progress.courseId, progress.lectureId),
              progress,
            ] as const
        );

        if (cancelled) return;
        setCourses(catalogCourses);
        setProgressMap(Object.fromEntries(entries));
      } catch (err: unknown) {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard data."
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadDashboardData();
    return () => {
      cancelled = true;
    };
  }, [signedInEmail]);

  const lectures = courses.flatMap((course) =>
    course.lectures.map((lecture) => ({ course, lecture }))
  );
  const inProgressLecture = lectures.find(({ course, lecture }) => {
    const progress = progressMap[progressMapKey(course.id, lecture.id)];
    return progress?.status === "in-progress";
  });
  const continueTarget = inProgressLecture ?? null;
  const remainingLectures = continueTarget
    ? lectures.filter(
        ({ course, lecture }) =>
          progressMapKey(course.id, lecture.id) !==
          progressMapKey(continueTarget.course.id, continueTarget.lecture.id)
      )
    : lectures;
  const continueProgress = continueTarget
    ? progressMap[
        progressMapKey(continueTarget.course.id, continueTarget.lecture.id)
      ]?.currentSlide ?? 0
    : 0;
  const continueTotal = continueTarget?.lecture.slides.length ?? 0;
  const continueCompleted =
    continueTotal > 0 && continueProgress >= continueTotal;
  const continueActionLabel = continueCompleted
    ? "Review Lecture"
    : continueProgress > 0
      ? "Resume Lecture"
      : "Start Lecture";

  function openLecture(lectureId: string) {
    navigate(`/lectures/${lectureId}`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7f9] text-slate-900 antialiased">
      <SiteHeader
        courseTitle={courses[0]?.title ?? DEFAULT_COURSE_TITLE}
        signedInEmail={signedInEmail}
        onSignOut={onSignOut}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {sessionError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {sessionError}
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        ) : null}

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 text-sm text-slate-500 shadow-sm">
            Loading lecture catalog...
          </div>
        ) : (
          <>
            {continueTarget ? (
              <section>
                <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                  Continue Learning
                </h2>
                <article className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <h3 className="text-lg font-bold text-slate-900 sm:text-xl">
                      {continueTarget.lecture.title}
                    </h3>
                    <ProgressBar
                      currentIndex={continueProgress}
                      totalSlides={continueTotal}
                    />
                    {continueTotal > 0 ? (
                      <p className="text-xs text-slate-500">
                        {continueTotal}{" "}
                        {continueTotal === 1 ? "slide" : "slides"} total
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={continueTotal === 0}
                    onClick={() =>
                      openLecture(continueTarget.lecture.id)
                    }
                    className="shrink-0 self-start rounded-xl bg-[#083754] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#05263b] disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
                  >
                    {continueTotal === 0 ? "Coming Soon" : continueActionLabel}
                  </button>
                </article>
              </section>
            ) : null}

            {lectures.length === 0 ? (
              <p className="rounded-2xl border border-slate-200/90 bg-white p-6 text-sm text-slate-500 shadow-sm">
                No lectures are available yet.
              </p>
            ) : null}

            {remainingLectures.length > 0 ? (
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Course Lectures
                  </h2>
                  <span className="text-xs text-slate-400">
                    Remaining syllabus items
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {remainingLectures.map(({ course, lecture }) => {
                    const progress =
                      progressMap[progressMapKey(course.id, lecture.id)] ??
                      ({
                        courseId: course.id,
                        lectureId: lecture.id,
                        status: "not-started",
                        currentSlide: 0,
                      } satisfies UserLectureProgress);
                    const total = lecture.slides.length;
                    const completed = progress.status === "completed";
                    const isLocked = progress.status === "locked";
                    const unavailable = total === 0;
                    const actionLabel = unavailable
                      ? "Coming Soon"
                      : isLocked
                        ? "View Syllabus"
                        : completed
                          ? "Review"
                          : progress.status === "in-progress"
                            ? "Resume"
                            : "Start";
                    const actionClass = isLocked || unavailable
                      ? "border-slate-200 bg-slate-100 text-slate-400"
                      : progress.status === "in-progress"
                        ? "border-[#083754] bg-[#083754] text-white hover:bg-[#05263b]"
                        : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50";

                    return (
                      <article
                        key={progressMapKey(course.id, lecture.id)}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
                      >
                        <div className="space-y-2.5">
                          <h3 className="font-semibold leading-snug text-slate-900">
                            {lecture.title}
                          </h3>
                          <ProgressBar
                            currentIndex={progress.currentSlide}
                            totalSlides={total}
                            compact
                            statusLabel={
                              unavailable
                                ? "Content unavailable"
                                : isLocked
                                  ? "Locked / Upcoming"
                                  : undefined
                            }
                            showPercent={!isLocked && !unavailable}
                          />
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                          <span className="text-xs text-slate-500">
                            {total} {total === 1 ? "slide" : "slides"}
                          </span>
                          <button
                            type="button"
                            disabled={isLocked || unavailable}
                            onClick={() => {
                              openLecture(lecture.id);
                            }}
                            className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${actionClass}`}
                          >
                            {actionLabel}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : null}
          </>
        )}
      </main>
      <div className="mt-4">
        <SiteFooter />
      </div>
    </div>
  );
}

function ProgressBar({
  currentIndex,
  totalSlides,
  compact = false,
  statusLabel,
  showPercent = true,
}: {
  currentIndex: number;
  totalSlides: number;
  compact?: boolean;
  statusLabel?: string;
  showPercent?: boolean;
}) {
  if (totalSlides <= 0) {
    return <p className="text-xs text-slate-500">No slides available</p>;
  }

  const clampedIndex = Math.max(0, Math.min(currentIndex, totalSlides));
  const completed = clampedIndex >= totalSlides;
  const percent = completed
    ? 100
    : Math.round((clampedIndex / totalSlides) * 100);
  const status =
    statusLabel ??
    (completed
      ? "Completed"
      : clampedIndex === 0
        ? "Not started"
        : `In progress · Slide ${clampedIndex} of ${totalSlides}`);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span
          className={
            completed
              ? "font-semibold text-emerald-700"
              : clampedIndex > 0
                ? "font-semibold text-amber-700"
                : ""
          }
        >
          {status}
        </span>
        {showPercent ? (
          <span className="font-semibold tabular-nums text-slate-800">
            {percent}%
          </span>
        ) : null}
      </div>
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-100 ${
          compact ? "h-1.5" : "h-2.5"
        }`}
      >
        <div
          className={`h-full transition-all ${
            completed ? "bg-emerald-600" : "bg-[#083754]"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
