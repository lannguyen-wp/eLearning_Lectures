import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import mdx from "@mdx-js/rollup";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { h5pContentPlugin } from "./src/engine/h5pContentPlugin";

const userDataPath = fileURLToPath(
  new URL("./src/courses/users.json", import.meta.url)
);
const progressEndpoint = "/api/user-progress";

interface UserProgressRecord {
  lectureId: string;
  status: string;
  currentSlide: number;
}

interface UserRecord {
  email: string;
  role: "student" | "instructor" | "developer";
  progress: UserProgressRecord[];
}

interface UserData {
  courseId: string;
  users: UserRecord[];
}

let progressWriteQueue = Promise.resolve();

async function readUserData(): Promise<UserData> {
  return JSON.parse(await readFile(userDataPath, "utf8")) as UserData;
}

function respond(
  response: import("node:http").ServerResponse,
  status: number,
  body: unknown
) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(body));
}

function userProgressApi() {
  return {
    name: "user-progress-api",
    configureServer(server: import("vite").ViteDevServer) {
      server.middlewares.use(async (request, response, next) => {
        const url = new URL(
          request.url ?? "/",
          `http://${request.headers.host ?? "localhost"}`
        );
        if (url.pathname !== progressEndpoint) {
          next();
          return;
        }

        try {
          if (request.method === "GET") {
            const email = url.searchParams.get("email")?.trim().toLowerCase();
            if (!email) {
              respond(response, 400, { error: "User email is required." });
              return;
            }

            const data = await readUserData();
            const user = data.users.find(
              (item) => item.email.toLowerCase() === email
            );
            if (!user) {
              respond(response, 404, { error: "User was not found." });
              return;
            }

            respond(response, 200, {
              courseId: data.courseId,
              progress: user.progress,
            });
            return;
          }

          if (request.method === "POST") {
            const body = await readRequestBody(request);
            const email =
              typeof body.email === "string"
                ? body.email.trim().toLowerCase()
                : "";
            const lectureId =
              typeof body.lectureId === "string" ? body.lectureId : "";
            const currentSlide = body.currentSlide;

            if (
              !email ||
              !lectureId ||
              typeof currentSlide !== "number" ||
              !Number.isInteger(currentSlide) ||
              currentSlide < 1
            ) {
              respond(response, 400, {
                error: "A user, lecture, and positive slide position are required.",
              });
              return;
            }

            const update = progressWriteQueue.then(async () => {
              const data = await readUserData();
              const user = data.users.find(
                (item) => item.email.toLowerCase() === email
              );
              if (!user) {
                respond(response, 404, { error: "User was not found." });
                return;
              }

              const lectureProgress = user.progress.find(
                (item) => item.lectureId === lectureId
              );
              if (!lectureProgress) {
                respond(response, 404, { error: "Lecture progress was not found." });
                return;
              }
              if (lectureProgress.status === "locked") {
                respond(response, 409, {
                  error: "Progress cannot be saved for a locked lecture.",
                });
                return;
              }

              lectureProgress.currentSlide = Math.max(
                lectureProgress.currentSlide,
                currentSlide
              );
              if (lectureProgress.status === "not-started") {
                lectureProgress.status = "in-progress";
              }

              await writeFile(
                userDataPath,
                `${JSON.stringify(data, null, 2)}\n`,
                "utf8"
              );
              respond(response, 200, {
                courseId: data.courseId,
                progress: user.progress,
              });
            });
            progressWriteQueue = update.then(
              () => undefined,
              () => undefined
            );
            await update;
            return;
          }

          response.setHeader("Allow", "GET, POST");
          respond(response, 405, { error: "Method not allowed." });
        } catch (error: unknown) {
          if (response.headersSent) return;
          respond(response, 500, {
            error:
              error instanceof Error
                ? error.message
                : "Failed to access user progress.",
          });
        }
      });
    },
  };
}

async function readRequestBody(
  request: import("node:http").IncomingMessage
): Promise<Record<string, unknown>> {
  let rawBody = "";
  for await (const chunk of request) {
    rawBody += chunk.toString();
    if (rawBody.length > 10_000) {
      throw new Error("Progress request is too large.");
    }
  }

  const parsed: unknown = JSON.parse(rawBody);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Progress request must be a JSON object.");
  }
  return parsed as Record<string, unknown>;
}

export default defineConfig({
  plugins: [
    userProgressApi(),
    h5pContentPlugin(),
    mdx({
      remarkPlugins: [remarkGfm, remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
    react(),
    tailwindcss(),
  ],
});