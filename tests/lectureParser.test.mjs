import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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

test("legacy FlipCard remains available without being registered in lecture MDX", async () => {
  const { FlipCard } = await server.ssrLoadModule("/src/engine/lectureMdxComponents_legacy.tsx");
  assert.equal(components.lectureMdxComponents.FlipCard, undefined);
  const image = renderToStaticMarkup(createElement(FlipCard, {
    front: "coin-flip.png", frontAlt: "Coin", back: "Answer",
  }));
  assert.match(image, /aria-label="Flip to back of Coin"/);
  assert.match(image, /src="\/courses\/geog4553\/lec03\/images\/coin-flip.png"/);
  const text = renderToStaticMarkup(createElement(FlipCard, {
    front: "**Bold** and *italic*", back: "Answer",
  }));
  assert.match(text, /<strong>Bold<\/strong> and <em>italic<\/em>/);
});

test("H5P card content is generated from MDX and served under the configured base", async () => {
  const { h5pContentPlugin } = await server.ssrLoadModule("/src/engine/h5pContentPlugin.ts");
  const plugin = h5pContentPlugin();
  plugin.configResolved({ root: process.cwd(), base: "/lectures/", env: {} });
  let middleware;
  plugin.configureServer({ middlewares: { use: (fn) => { middleware = fn; } } });

  const card = '<H5PCard front="coin-flip.png" frontAlt="Coin" back="**Answer** text" />';
  await plugin.transform(`${card}\n\n${card}`, "example.mdx");
  const assets = [];
  plugin.generateBundle.call({ emitFile: (asset) => assets.push(asset) });
  assert.equal(assets.length, 1);
  const content = JSON.parse(assets[0].source);
  assert.equal(content.dialogs[0].answer, "<p><strong>Answer</strong> text</p>");
  assert.equal(content.dialogs[0].imageAltText, "Coin");
  assert.ok(content.dialogs[0].image.width > 0);
  const contentUrl = `http://localhost/lectures/${assets[0].fileName}`;
  assert.equal(new URL(content.dialogs[0].image.path, contentUrl).pathname,
    "/courses/geog4553/lec03/images/coin-flip.png");

  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; },
  };
  middleware({ url: new URL(contentUrl).pathname }, response, () => assert.fail("not served"));
  assert.equal(response.body, assets[0].source);
  assert.equal(response.headers["Content-Type"], "application/json");
});

test("H5P card generation rejects invalid author input", async () => {
  const { h5pContentPlugin } = await server.ssrLoadModule("/src/engine/h5pContentPlugin.ts");
  const plugin = h5pContentPlugin();
  plugin.configResolved({ root: process.cwd(), base: "/", env: {} });
  for (const card of [
    '<H5PCard front={image} frontAlt="Coin" back="Answer" />',
    '<H5PCard front="../coin-flip.png" frontAlt="Coin" back="Answer" />',
    '<H5PCard front="coin-flip.png" frontAlt="Coin" />',
  ]) {
    await assert.rejects(() => plugin.transform(card, "example.mdx"), /H5PCard/);
  }
  await assert.rejects(
    () => plugin.transform('<H5PCard front="missing.png" frontAlt="Coin" back="Answer" />', "example.mdx"),
    /ENOENT/
  );
});

test("neighborhood matching has non-overlapping zones and correct answers", async () => {
  const content = JSON.parse(await readFile(
    "public/h5p/neighborhood/drag/content/content.json", "utf8"
  ));
  const { width, height } = content.question.settings.size;
  const { elements, dropZones } = content.question.task;
  assert.deepEqual(dropZones.map((zone) => zone.correctElements), [["0"], ["1"], ["2"]]);
  assert.equal(content.behaviour.enableRetry, true);
  for (const element of elements) {
    assert.deepEqual(element.dropZones, ["0", "1", "2"]);
  }
  for (let index = 0; index < dropZones.length; index++) {
    const zone = dropZones[index];
    const bottom = zone.y / 100 * height + zone.height * width / 50;
    assert.ok(zone.x / 100 * width + zone.width * width / 50 <= width);
    assert.ok(bottom <= height);
    if (dropZones[index + 1]) {
      assert.ok(bottom <= dropZones[index + 1].y / 100 * height);
    }
  }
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
  const firstCardsHtml = renderToStaticMarkup(createElement(
    Fragment,
    null,
    lecture.slides[1].content
  ));
  assert.equal((firstCardsHtml.match(/class="h5p-trial"/g) ?? []).length, 2);
  assert.match(firstCardsHtml, /grid-column:15 \/ span 9;grid-row:5 \/ span 20/);
  assert.match(firstCardsHtml, /grid-column:15 \/ span 9;grid-row:27 \/ span 20/);
  const neighborhood = lecture.slides.find((slide) => slide.id === "lec03-w03");
  const neighborhoodHtml = renderToStaticMarkup(createElement(Fragment, null, neighborhood.content));
  assert.equal((neighborhoodHtml.match(/class="feature-panel"/g) ?? []).length, 2);
  assert.match(neighborhoodHtml, /aria-label="Contiguity rule"/);
  assert.match(neighborhoodHtml, /grid-column:15 \/ span 8;grid-row:17 \/ span 29/);
  assert.match(neighborhoodHtml, /aria-label="Spatial neighborhood image slider"/);
  assert.doesNotMatch(neighborhoodHtml, /aria-label="Neighbor method"/);
  assert.equal(lecture.slides[6].section, "Module 2 - Spatial Autocorrelation");
  const h5pSlideHtml = renderToStaticMarkup(createElement(
    Fragment,
    null,
    lecture.slides[6].content
  ));
  assert.doesNotMatch(h5pSlideHtml, /class="h5p-trial"/);
  assert.match(h5pSlideHtml, /Spatial neighborhood image slider/);
  assert.match(h5pSlideHtml, /Select a method to see its neighbors\./);
  assert.doesNotMatch(h5pSlideHtml, /Choose an H5P activity|Image Hotspots|Drag and Drop/);
  assert.doesNotMatch(h5pSlideHtml, /h5p-preview\.html/);
  assert.equal(lecture.slides[15].section, "Module 3 – Hot Spot Analysis");
  assert.equal(lecture.slides[18].section, "Module 4 – Point Pattern Analysis");
  assert.equal(course.lectures.find((item) => item.id === "lec01-basic-spatial-operations").slides.length, 0);
});
