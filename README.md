# GEOG4553 eLearning Lectures

## Application pages and lecture data flow

The app has three routes: `/login` for user sign-in, `/dashboard` for course
and progress selection, and `/lectures/:lectureId` for the lecture player.
Opening `/` redirects to the dashboard when signed in and to the login page
otherwise.

`courseCatalog.ts` combines course metadata with slide records from MDX.
`userData.ts` handles demo authentication from `users.json` and reads progress
through the Vite development server's `/api/user-progress` route. User records
have a `student`, `instructor`, or `developer` role. The login form defaults to
`demo.dev@mtroyal.ca`. The route writes the highest slide position reached
back to `users.json` when a user selects **Next Slide**, so reopening the
lecture resumes there.
This JSON-backed progress API is available in the Vite development server;
a deployed app needs an equivalent writable server API.

Lecture MDX is parsed by `lectureParser.ts` into slide records. The lecture
page passes those records to its layout components: the outline reads section
and title metadata, while the slide canvas renders each slide's content.
`LecturePage.tsx` arranges the outline, canvas, and transcript. The
`useLecturePlayer` hook in the engine manages current-slide state, unlocking,
and navigation. The canvas uses a 16:9 aspect ratio. New slides use
`GridSlide` and `GridItem` to position content on a declared row-and-column
grid.

## Authoring lecture slides

Each lecture can contain an optional `introduction.mdx` followed by numbered
files such as `lecture_p1.mdx`, `lecture_p2.mdx`, and `lecture_p3.mdx`,
typically one per section. Add as many parts as needed; they are loaded in
numeric order, including numbers above 9. Use positive numbers without leading
zeroes. A lecture may instead use a single `lecture.mdx`, but cannot mix it
with an introduction or numbered parts.

Each MDX file combines Markdown with JSX components. Use `<SectionTitle>` for
outline sections and `<GridSlide>` for each new playable slide. A section
continues into the next part until another `<SectionTitle>` is encountered.
The canvas has no visible slide title: `outlineTitle` is metadata for the
lecture outline. Put canvas content inside `<GridItem>` elements and position
each item with 1-based `column` and `row` values plus spans.

```mdx
<SectionTitle module="0" title="Introduction" />

<GridSlide
  id="w01"
  outlineTitle="Today's Lecture"
  columns={12}
  rows={4}
  insetX={5}
>
  <GridItem marker="□" column={1} row={1} columnSpan={12} rowSpan={1}>
    **Spatial Statistics:** an overview of today's topics.
  </GridItem>
</GridSlide>
```

`GridSlide` dimensions must be positive integers, and each `GridItem` must fit
within its slide's grid. Optional `insetX` and `columnGap` set the horizontal
inset and column gutter as percentages of the grid width. `GridItem` supports
an optional marker and `bulletStyle="circle"` for circular Markdown bullets.
Developer accounts see the Grid guide below the transcript, with the grid and
red `GridItem` borders enabled by default. It previews a light row-and-column
overlay aligned to the slide's full grid area (default: 24 columns × 50 rows);
enter counts from 1 to 100 and use **Hide grid** or **Hide item borders** to
toggle the overlays. Position labels appear about every 3 columns and 5 rows.
These guides affect the preview only and do not change MDX layout values.
Grid-slide typography, spacing, and callouts scale with the
canvas width so the slide keeps the same proportions at different display sizes.
Slide IDs are prefixed with the lecture ID and
`outlineTitle` appears only in the lecture outline. A `GridSlide` may have no
`GridItem`s yet, allowing its outline entry and canvas placeholder to be added
before its content. `SectionTitle` blocks add outline sections but do not
become slides. Supported content widgets include `Callout`, `ContentPanel`,
`ContentSwitcher`, `FeaturePanel`, and `H5PCard`.
Reusable MDX components live in `src/engine/lectureMdxComponents.tsx`;
lecture-specific components and styles live beside their lecture's MDX files.
Components are registered in `lectureParser.ts` and import their styles; shared
styles remain in `src/components/css`.
`ContentPanel` provides a titled container for Markdown, images, or other
content. Place it inside a `GridItem` to control its position and minimum size:

```mdx
<GridItem column={2} row={10} columnSpan={10} rowSpan={30}>
  <ContentPanel title="Examples">

- **First:** An explanation.
- **Second:** Another explanation.

</ContentPanel>
</GridItem>
```

`FeaturePanel` provides a full-size bordered container for interactive
features or other content. Place it directly inside a `GridItem`:

```mdx
<GridItem column={3} row={17} columnSpan={9} rowSpan={29}>
  <FeaturePanel>
    <ContiguityGrid />
  </FeaturePanel>
</GridItem>
```

`ContentSwitcher` displays one labeled image or text option at a time, with
buttons below the content. The first option is selected initially. Set its
`label` for the button group and optionally provide an `instruction`:

```mdx
<ContentSwitcher
  label="Examples"
  instruction="Select an example."
  options={[
    { label: "Image", type: "image", src: "/courses/example/images/map.png", alt: "Example map" },
    { label: "Text", type: "text", text: "An explanation." }
  ]}
/>
```

Image `src` values are URLs; lecture MDX can import `getLectureMediaUrl` from
`src/config/assets.ts` to respect the configured asset base URL, as slide 3 does.
Inline and display math are supported.

Slide 2 includes experimental, locally served H5P Dialog Cards. Author each
card directly in MDX, using a local image filename, its alternative text, and
Markdown for the back:

```mdx
<H5PCard
  front="coin-flip.png"
  frontAlt="Coin flip card with heads and tails"
  back="**Independent Observations**: One coin flip does not affect the next."
/>
```

These three attributes must be literal strings. Images come from
`public/courses/geog4553/lec03/images/`; PNG, JPEG, GIF, and WebP files are
supported. The engine generates the H5P content from MDX during development
and builds. The bundled H5P libraries and their license notices are needed for
playback. `src/components/css/style-h5p.css` contains the H5P styling.
Card-level progress is not saved. This is a playback trial, not an H5P editor.
On a mouse, hover over a card to turn it; the Turn button remains available
when focused with the keyboard and on touch devices.

The original React `FlipCard` is preserved in
`src/engine/lectureMdxComponents_legacy.tsx` with its styles in
`src/components/css/style-legacy.css`. It is not registered for lecture MDX;
to reuse it, import and add it to `lectureMdxComponents` in
`src/engine/lectureMdxComponents.tsx`. Its image filenames resolve under
`public/courses/geog4553/lec03/images/`.

Slides 3 and 7 use `<H5PNeighborhood />` to display an Image Slider. Its content is
authored in `public/h5p/neighborhood/slider/content/content.json`, rather than
in MDX. The labeled Distance and k-Nearest Neighbors buttons navigate the two
images. Local image copies allow playback under an app base path. The earlier
Image Hotspots and Drag and Drop examples remain in `public/h5p/neighborhood`
but are not displayed. Runtime libraries and upstream license notices are in
`public/h5p/libraries`.

For a lecture with no slide information, leave `lecture.mdx` or a numbered part
empty. The outline and canvas stay blank, navigation buttons remain visible but
disabled, and the transcript section remains visible without content.