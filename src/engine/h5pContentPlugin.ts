import { readFile } from "node:fs/promises";
import { posix, resolve } from "node:path";
import { createProcessor } from "@mdx-js/mdx";
import { imageSize } from "image-size";
import { micromark } from "micromark";
import { visit } from "unist-util-visit";
import type { Plugin, ResolvedConfig } from "vite";
import { getH5PCardKey, type H5PCardContent } from "./h5pCardData";

const generatedPrefix = "h5p/generated/";
const imageDirectory = "courses/geog4553/lec03/images";
const imageTypes: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};

function readCardAttributes(attributes: unknown, source: string): H5PCardContent {
  if (!Array.isArray(attributes)) throw new Error(`Invalid H5PCard in ${source}.`);
  const values: Record<string, string> = {};
  for (const attribute of attributes) {
    if (
      typeof attribute !== "object" || attribute === null ||
      attribute.type !== "mdxJsxAttribute" ||
      typeof attribute.name !== "string" ||
      !["front", "frontAlt", "back"].includes(attribute.name) ||
      typeof attribute.value !== "string" ||
      attribute.name in values
    ) {
      throw new Error(`H5PCard in ${source} requires literal front, frontAlt and back attributes.`);
    }
    values[attribute.name] = attribute.value;
  }
  const { front, frontAlt, back } = values;
  if (!front || !frontAlt || !back) {
    throw new Error(`H5PCard in ${source} requires non-empty front, frontAlt and back attributes.`);
  }
  if (!/^[\w .-]+\.(png|jpe?g|gif|webp)$/i.test(front) || front.includes("..")) {
    throw new Error(`H5PCard front in ${source} must be a local image filename.`);
  }
  return { front, frontAlt, back };
}

async function createContent(
  card: H5PCardContent,
  key: string,
  config: ResolvedConfig
): Promise<string> {
  const imagePath = resolve(config.root, "public", imageDirectory, card.front);
  const image = imageSize(await readFile(imagePath));
  if (!image.width || !image.height) throw new Error(`Cannot determine image dimensions: ${imagePath}`);

  const configuredBase = (config.env.VITE_ASSET_BASE_URL || "/courses").replace(/\/+$/, "");
  const imageSuffix = `geog4553/lec03/images/${encodeURIComponent(card.front)}`;
  const imageUrl = /^https?:\/\//i.test(configuredBase)
    ? `${configuredBase}/${imageSuffix}`
    : posix.relative(
        posix.join(config.base, generatedPrefix, key),
        posix.join(configuredBase, imageSuffix)
      );
  const extension = card.front.split(".").pop()?.toLowerCase() ?? "";

  return JSON.stringify({
    dialogs: [{
      text: "<p>&nbsp;</p>",
      answer: micromark(card.back),
      tips: {},
      image: { path: imageUrl, mime: imageTypes[extension], width: image.width, height: image.height },
      imageAltText: card.frontAlt,
    }],
    next: "Next",
    answer: "Turn",
    prev: "Previous",
    retry: "Try again",
    progressText: "Card @card of @total",
    behaviour: {
      scaleTextNotCard: true,
      enableRetry: false,
      disableBackwardsNavigation: false,
      randomCards: false,
      maxProficiency: 5,
      quickProgression: false,
    },
    cardFrontLabel: "Card front",
    cardBackLabel: "Card back",
    tipButtonLabel: "Show tip",
    audioNotSupported: "Your browser does not support audio.",
    mode: "normal",
  });
}

export function h5pContentPlugin(): Plugin {
  let config: ResolvedConfig;
  const files = new Map<string, Map<string, string>>();

  return {
    name: "h5p-mdx-content",
    enforce: "pre",
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
        const base = config.base === "./" ? "/" : config.base;
        const path = (pathname.startsWith(base) ? pathname.slice(base.length) : pathname.replace(/^\//, ""));
        if (!path.startsWith(generatedPrefix)) return next();
        for (const entries of files.values()) {
          const content = entries.get(path);
          if (content !== undefined) {
            response.setHeader("Content-Type", "application/json");
            response.setHeader("Cache-Control", "no-store");
            response.end(content);
            return;
          }
        }
        response.statusCode = 404;
        response.end("H5P card content not found.");
      });
    },
    async transform(source, id) {
      const file = id.split("?")[0];
      if (!file.endsWith(".mdx")) return;
      const cards: H5PCardContent[] = [];
      visit(createProcessor().parse(source), (node) => {
        if (
          (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") &&
          "name" in node && node.name === "H5PCard" && "attributes" in node
        ) {
          cards.push(readCardAttributes(node.attributes, file));
        }
      });
      const entries = new Map<string, string>();
      for (const card of cards) {
        const key = getH5PCardKey(card);
        const path = `${generatedPrefix}${key}/content.json`;
        const content = await createContent(card, key, config);
        const existing = entries.get(path);
        if (existing !== undefined && existing !== content) throw new Error(`H5P card key collision: ${file}`);
        entries.set(path, content);
      }
      for (const [otherFile, otherEntries] of files) {
        if (otherFile === file) continue;
        for (const [path, content] of entries) {
          const existing = otherEntries.get(path);
          if (existing !== undefined && existing !== content) throw new Error(`H5P card key collision: ${file}`);
        }
      }
      files.set(file, entries);
    },
    generateBundle() {
      const generated = new Map<string, string>();
      for (const entries of files.values()) {
        for (const [fileName, source] of entries) {
          const existing = generated.get(fileName);
          if (existing !== undefined && existing !== source) throw new Error(`H5P card key collision: ${fileName}`);
          if (existing === undefined) {
            generated.set(fileName, source);
            this.emitFile({ type: "asset", fileName, source });
          }
        }
      }
    },
  };
}
