import { Fragment, isValidElement, type ReactNode } from "react";
import {
  lectureMdxComponents,
  GridItem,
  GridSlide,
  SectionTitle,
  type GridItemProps,
  type GridSlideProps,
  type SectionTitleProps,
} from "./lectureMdxComponents";
import { ContiguityGrid } from "../courses/geog4553/lec03-spatial-stats-p1/lec03";
import type { LectureSlide } from "./courseCatalog";

const registeredMdxComponents = {
  ...lectureMdxComponents,
  ContiguityGrid,
};

interface LectureMdxModule {
  default: (props: {
    components: typeof registeredMdxComponents;
  }) => ReactNode;
}

const lectureModules = import.meta.glob<LectureMdxModule>(
  [
    "../courses/*/*/lecture.mdx",
    "../courses/*/*/introduction.mdx",
    "../courses/*/*/lecture_p*.mdx",
  ],
  { eager: true }
);

export function parseLectureModules(
  lecturePath: string,
  lectureId: string
): LectureSlide[] {
  const modules = resolveLectureModules(lecturePath, lectureId, lectureModules);
  return readLectureSlides(
    modules.map((module) => module.default({ components: registeredMdxComponents })),
    lectureId
  );
}

export function resolveLectureModules(
  lecturePath: string,
  lectureId: string,
  modules: Record<string, LectureMdxModule>
): LectureMdxModule[] {
  const legacyPath = `${lecturePath}/lecture.mdx`;
  const legacyModule = modules[legacyPath];
  const introduction = modules[`${lecturePath}/introduction.mdx`];
  const partPrefix = `${lecturePath}/lecture_p`;
  const parts = Object.entries(modules)
    .filter(([path]) => path.startsWith(partPrefix))
    .map(([path, module]) => {
      const fileName = path.slice(lecturePath.length + 1);
      const match = /^lecture_p([1-9]\d*)\.mdx$/.exec(fileName);
      const partNumber = match ? Number(match[1]) : NaN;
      if (!Number.isSafeInteger(partNumber)) {
        throw new Error(`Invalid lecture part filename "${path}".`);
      }
      return { partNumber, module };
    })
    .sort((a, b) => a.partNumber - b.partNumber);

  if (legacyModule && (introduction || parts.length > 0)) {
    throw new Error(
      `Lecture "${lectureId}" cannot have both lecture.mdx and introduction or numbered parts.`
    );
  }
  if (!legacyModule && !introduction && parts.length === 0) {
    throw new Error(`Missing lecture content files in "${lecturePath}".`);
  }

  return legacyModule
    ? [legacyModule]
    : [...(introduction ? [introduction] : []), ...parts.map((part) => part.module)];
}

export function readLectureSlides(node: ReactNode, lectureId: string): LectureSlide[] {
  const slides: LectureSlide[] = [];
  let currentSection: string | undefined;
  const lecturePrefix = lectureId.split("-")[0];

  function visit(current: ReactNode) {
    if (current == null || typeof current === "boolean") return;
    if (Array.isArray(current)) {
      current.forEach(visit);
      return;
    }
    if (typeof current === "string" && !current.trim()) return;

    if (
      isValidElement<{ children?: ReactNode }>(current) &&
      current.type === Fragment
    ) {
      visit(current.props.children);
      return;
    }

    if (
      isValidElement<SectionTitleProps>(current) &&
      current.type === SectionTitle
    ) {
      const section = current.props.title.trim();
      if (!section) throw new Error("Lecture section headings cannot be empty.");
      currentSection = section;
      return;
    }

    if (
      isValidElement<GridSlideProps>(current) &&
      current.type === GridSlide
    ) {
      const { id: sourceId, outlineTitle, columns, rows, children } =
        current.props;
      const { insetX = 0, columnGap = 0 } = current.props;
      const title = outlineTitle.trim();
      if (!/^[a-z0-9][a-z0-9_-]*$/i.test(sourceId)) {
        throw new Error("GridSlide IDs must contain only letters, numbers, _ or -.");
      }
      if (!title) {
        throw new Error("Every GridSlide needs an outlineTitle.");
      }
      assertPositiveInteger(columns, "GridSlide columns");
      assertPositiveInteger(rows, "GridSlide rows");
      assertGridInset(insetX, "GridSlide insetX");
      assertGridInset(columnGap, "GridSlide columnGap");
      validateGridItems(children, columns, rows);

      slides.push({
        id: `${lecturePrefix}-${sourceId.toLowerCase()}`,
        title,
        outlineTitle: title,
        section: currentSection,
        heading: title,
        grid: { columns, rows, insetX, columnGap },
        content: children,
      });
      return;
    }

    if (isValidElement(current) && current.type === "hr") return;

    throw new Error(
      "Lecture MDX top-level entries must be SectionTitle or GridSlide components."
    );
  }

  visit(node);
  return slides;
}

function validateGridItems(
  children: ReactNode,
  columns: number,
  rows: number
) {
  const items = Array.isArray(children) ? children : [children];

  for (const child of items) {
    if (
      child == null ||
      typeof child === "boolean" ||
      (typeof child === "string" && !child.trim())
    ) {
      continue;
    }
    if (!isValidElement<GridItemProps>(child) || child.type !== GridItem) {
      throw new Error("GridSlide children must be GridItem components.");
    }

    const { column, row, columnSpan, rowSpan } = child.props;
    assertPositiveInteger(column, "GridItem column");
    assertPositiveInteger(row, "GridItem row");
    assertPositiveInteger(columnSpan, "GridItem columnSpan");
    assertPositiveInteger(rowSpan, "GridItem rowSpan");
    if (column + columnSpan - 1 > columns || row + rowSpan - 1 > rows) {
      throw new Error("GridItem placement exceeds its GridSlide dimensions.");
    }
  }
}

function assertPositiveInteger(value: number, name: string) {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }
}

function assertGridInset(value: number, name: string) {
  if (!Number.isFinite(value) || value < 0 || value > 40) {
    throw new Error(`${name} must be a number from 0 to 40.`);
  }
}

