import { useState } from "react";
import type { LectureSummary } from "./courseCatalog";

interface UseLecturePlayerProps {
  lecture: LectureSummary;
  startIndex: number;
  unlockedThroughIndex: number;
}

export function useLecturePlayer({
  lecture,
  startIndex,
  unlockedThroughIndex,
}: UseLecturePlayerProps) {
  const totalSlides = lecture.slides.length;
  const initialIndex =
    totalSlides > 0
      ? Math.min(Math.max(startIndex, 0), totalSlides - 1)
      : 0;
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [furthestUnlockedIndex, setFurthestUnlockedIndex] = useState(() =>
    totalSlides > 0
      ? Math.min(
          Math.max(unlockedThroughIndex, initialIndex),
          totalSlides - 1
        )
      : 0
  );
  const [isOutlineOpen, setIsOutlineOpen] = useState(true);
  const currentSlide = lecture.slides[currentIndex];
  const slideNumber = currentIndex + 1;
  const progressPercent =
    totalSlides > 0 ? Math.round((slideNumber / totalSlides) * 100) : 0;

  function goToSlide(index: number) {
    if (index >= 0 && index <= furthestUnlockedIndex) {
      setCurrentIndex(index);
    }
  }

  function goToNextSlide() {
    const nextIndex = Math.min(totalSlides - 1, currentIndex + 1);
    if (nextIndex < 0) return;

    setCurrentIndex(nextIndex);
    setFurthestUnlockedIndex((furthest) => Math.max(furthest, nextIndex));
  }

  function toggleOutline() {
    setIsOutlineOpen((open) => !open);
  }

  return {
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
  };
}
