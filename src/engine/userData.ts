import userRecords from "../courses/users.json";

export type UserRole = "student" | "instructor" | "developer";

function isUserRole(role: unknown): role is UserRole {
  return role === "student" || role === "instructor" || role === "developer";
}

export type LectureStatus =
  | "not-started"
  | "in-progress"
  | "completed"
  | "locked";

export interface UserLectureProgress {
  courseId: string;
  lectureId: string;
  status: LectureStatus;
  currentSlide: number;
}

function isLectureStatus(status: string): status is LectureStatus {
  return ["not-started", "in-progress", "completed", "locked"].includes(status);
}

function findUser(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  return userRecords.users.find(
    (user) => user.email.toLowerCase() === normalizedEmail
  );
}

export function isKnownUser(email: string): boolean {
  return findUser(email) !== undefined;
}

export function getUserRole(email: string): UserRole | undefined {
  const role = findUser(email)?.role;
  return isUserRole(role) ? role : undefined;
}

export function authenticateUser(email: string, password: string): boolean {
  const user = findUser(email);
  return (
    user !== undefined &&
    isUserRole(user.role) &&
    user.password === password
  );
}

export async function getUserProgress(
  email: string
): Promise<UserLectureProgress[]> {
  const response = await fetch(
    `/api/user-progress?email=${encodeURIComponent(email)}`
  );
  const data: unknown = await response.json();
  if (!response.ok) {
    throw new Error(
      readErrorMessage(data, "Failed to load user progress.")
    );
  }
  if (
    typeof data !== "object" ||
    data === null ||
    !("courseId" in data) ||
    typeof data.courseId !== "string" ||
    !("progress" in data) ||
    !Array.isArray(data.progress)
  ) {
    throw new Error("The server returned invalid user progress data.");
  }

  const courseId = data.courseId;
  return data.progress.map((progress: unknown) => {
    if (
      typeof progress !== "object" ||
      progress === null ||
      !("lectureId" in progress) ||
      typeof progress.lectureId !== "string" ||
      !("status" in progress) ||
      typeof progress.status !== "string" ||
      !("currentSlide" in progress) ||
      typeof progress.currentSlide !== "number" ||
      !Number.isInteger(progress.currentSlide) ||
      progress.currentSlide < 0
    ) {
      throw new Error("The server returned invalid lecture progress.");
    }
    if (!isLectureStatus(progress.status)) {
      throw new Error(
        `Invalid status "${progress.status}" for lecture "${progress.lectureId}".`
      );
    }

    return {
      courseId,
      lectureId: progress.lectureId,
      status: progress.status,
      currentSlide: Math.max(0, progress.currentSlide),
    };
  });
}

export async function saveUserProgress(
  email: string,
  lectureId: string,
  currentSlide: number
): Promise<void> {
  const response = await fetch("/api/user-progress", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, lectureId, currentSlide }),
  });
  if (!response.ok) {
    const data: unknown = await response.json();
    throw new Error(
      readErrorMessage(data, "Failed to save user progress.")
    );
  }
}

function readErrorMessage(data: unknown, fallback: string): string {
  return typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
    ? data.error
    : fallback;
}
