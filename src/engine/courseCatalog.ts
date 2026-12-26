import catalog from "../courses/lectures.json";
import { parseLectureModules } from "./lectureParser";
import type { ReactNode } from "react";

export type LectureStatus =
  | "not-started"
  | "in-progress"
  | "completed"
  | "locked";

export interface LectureSlide {
  id: string;
  title: string;
  outlineTitle?: string;
  section?: string;
  heading?: string;
  grid: {
    columns: number;
    rows: number;
    insetX?: number;
    columnGap?: number;
  };
  content?: ReactNode;
  transcript?: ReactNode;
  narration?: string;
}

export interface LectureSummary {
  id: string;
  title: string;
  slides: LectureSlide[];
}

export interface CourseSummary {
  id: string;
  title: string;
  themeFile: string;
  lectures: LectureSummary[];
}

export async function getCourses(): Promise<CourseSummary[]> {
  return catalog.courses.map((course) => ({
    ...course,
    lectures: course.lectures.map((lecture) => {
      const lecturePath = `../courses/${course.id}/${lecture.id}`;
      return {
        ...lecture,
        slides: parseLectureModules(lecturePath, lecture.id),
      };
    }),
  }));
}