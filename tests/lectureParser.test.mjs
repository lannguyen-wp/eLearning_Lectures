import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

let server;
let parser;
let components;

before(async () => {
  server = await createServer({
    appType: "custom",
    logLevel: "error",
    server: { middlewareMode: true },
  });
  parser = await server.ssrLoadModule("/src/engine/lectureParser.ts");
  components = await server.ssrLoadModule("/src/engine/lectureMdxComponents.tsx");
});

after(async () => {
  if (server) await server.close();
});

test("numbered parts are discovered in numeric order without a fixed count", () => {
  const introduction = { default: () => null };
  const first = { default: () => null };
  const second = { default: () => null };
  const tenth = { default: () => null };
  const modules = {
    "../courses/example/lecture/lecture_p10.mdx": tenth,
    "../courses/example/lecture/lecture_p2.mdx": second,
    "../courses/example/lecture/lecture_p1.mdx": first,
    "../courses/example/lecture/introduction.mdx": introduction,
    "../courses/example/other/lecture_p3.mdx": { default: () => null },
  };

  assert.deepEqual(
    parser.resolveLectureModules("../courses/example/lecture", "lecture", modules),
    [introduction, first, second, tenth]
  );
});

test("introduction and numbered parts are each optional", () => {
  const content = { default: () => null };
  const path = "../courses/example/lecture";
  assert.deepEqual(
    parser.resolveLectureModules(path, "lecture", { [`${path}/introduction.mdx`]: content }),
    [content]
  );
  assert.deepEqual(
    parser.resolveLectureModules(path, "lecture", { [`${path}/lecture_p1.mdx`]: content }),
    [content]
  );
});

test("legacy lectures work and ambiguous or invalid files fail explicitly", () => {
  const legacy = { default: () => null };
  const path = "../courses/example/lecture";
  assert.deepEqual(
    parser.resolveLectureModules(path, "lecture", { [`${path}/lecture.mdx`]: legacy }),
    [legacy]
  );
  assert.throws(
    () => parser.resolveLectureModules(path, "lecture", {
      [`${path}/lecture.mdx`]: legacy,
      [`${path}/lecture_p1.mdx`]: legacy,
    }),
    /cannot have both/
  );
  assert.throws(
    () => parser.resolveLectureModules(path, "lecture", {
      [`${path}/lecture.mdx`]: legacy,
      [`${path}/introduction.mdx`]: legacy,
    }),
    /cannot have both/
  );
  assert.throws(
    () => parser.resolveLectureModules(path, "lecture", {
      [`${path}/lecture_p01.mdx`]: legacy,
    }),
    /Invalid lecture part filename/
  );
  assert.throws(
    () => parser.resolveLectureModules(path, "lecture", {}),
    /Missing lecture content/
  );
});

test("a section continues across parts until the next section", () => {
  const { SectionTitle, GridSlide } = components;
  const slide = (id) => createElement(GridSlide, {
    id,
    outlineTitle: id,
    columns: 1,
    rows: 1,
  });
  const parts = [
    createElement(Fragment, null,
      createElement(SectionTitle, { module: "1", title: "First" }),
      slide("w01")
    ),
    createElement(Fragment, null,
      slide("w02"),
      createElement(SectionTitle, { module: "2", title: "Second" }),
      slide("w03")
    ),
  ];

  const slides = parser.readLectureSlides(parts, "lec03-example");
  assert.deepEqual(slides.map((item) => item.section), ["First", "First", "Second"]);
  assert.deepEqual(slides.map((item) => item.id), ["lec03-w01", "lec03-w02", "lec03-w03"]);
});

test("ContentPanel renders its title and arbitrary content", () => {
  const { ContentPanel, lectureMdxComponents } = components;
  assert.equal(lectureMdxComponents.ContentPanel, ContentPanel);
  const html = renderToStaticMarkup(createElement(
    ContentPanel,
    { title: "Examples" },
    createElement("ul", null, createElement("li", null, "Example text")),
    createElement("img", { src: "/example.png", alt: "Example image" })
  ));
  assert.match(html, /<h3[^>]*>Examples<\/h3>/);
  assert.match(html, /<li>Example text<\/li>/);
  assert.match(html, /<img[^>]*alt="Example image"/);
});

test("FeaturePanel is available in lecture MDX and renders its children", () => {
  const { FeaturePanel, lectureMdxComponents } = components;
  assert.equal(lectureMdxComponents.FeaturePanel, FeaturePanel);
  const html = renderToStaticMarkup(createElement(
    FeaturePanel,
    null,
    createElement("button", null, "Interactive feature")
  ));
  assert.match(html, /class="feature-panel"/);
  assert.match(html, /<button>Interactive feature<\/button>/);
});

test("individual FlipCard renders its image and accessible label", () => {
  const { FlipCard, lectureMdxComponents } = components;
  assert.equal(lectureMdxComponents.FlipCard, FlipCard);
  const html = renderToStaticMarkup(createElement(FlipCard, {
    front: "coin-flip.png",
    frontAlt: "Coin flip",
    back: "**Independent** observations",
  }));
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-label="Flip to back of Coin flip"/);
  assert.match(html, /src="\/courses\/geog4553\/lec03\/images\/coin-flip\.png"/);
});

test("split lecture retains its slides and existing empty lectures remain empty", async () => {
  const { getCourses } = await server.ssrLoadModule("/src/engine/courseCatalog.ts");
  const courses = await getCourses();
  const course = courses.find((item) => item.id === "geog4553");
  assert.ok(course);
  const lecture = course.lectures.find((item) => item.id === "lec03-spatial-stats-p1");
  assert.ok(lecture);
  assert.deepEqual(
    lecture.slides.map((item) => item.id),
    Array.from({ length: 26 }, (_, index) => `lec03-w${String(index + 1).padStart(2, "0")}`)
  );
  assert.equal(lecture.slides[0].section, "Introduction");
  assert.equal(lecture.slides[1].section, "Module 1 - Spatial Stats Foundation");
  const neighborhood = lecture.slides.find((slide) => slide.id === "lec03-w03");
  const neighborhoodHtml = renderToStaticMarkup(createElement(Fragment, null, neighborhood.content));
  assert.equal((neighborhoodHtml.match(/class="feature-panel"/g) ?? []).length, 2);
  assert.match(neighborhoodHtml, /aria-label="Contiguity rule"/);
  assert.match(neighborhoodHtml, /aria-label="Neighbor method"/);
  assert.equal(lecture.slides[6].section, "Module 2 - Spatial Autocorrelation");
  assert.equal(lecture.slides[15].section, "Module 3 – Hot Spot Analysis");
  assert.equal(lecture.slides[18].section, "Module 4 – Point Pattern Analysis");
  assert.equal(course.lectures.find((item) => item.id === "lec01-basic-spatial-operations").slides.length, 0);
});
