const rawBaseUrl = import.meta.env.VITE_ASSET_BASE_URL ?? "/courses";

export const ASSET_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

export function getLectureMediaUrl(
  courseId: string,
  lectureId: string,
  folder: "images" | "gifs",
  fileName: string
): string {
  return `${ASSET_BASE_URL}/${courseId}/${lectureId}/${folder}/${fileName}`;
}