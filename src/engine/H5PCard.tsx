import { useEffect, useId, useRef, useState } from "react";
import frameJs from "h5p-standalone/dist/frame.bundle.js?url";
import frameCss from "h5p-standalone/dist/styles/h5p.css?url";
import h5pCss from "../components/css/style-h5p.css?url";
import { getH5PCardKey, type H5PCardContent } from "./h5pCardData";
import { queueH5PInitialization } from "./h5pInitialization";

function waitForCardControls(iframe: HTMLIFrameElement, signal: AbortSignal) {
  return new Promise<{
    card: Element;
    button: HTMLButtonElement;
    text: HTMLElement;
  }>((resolve, reject) => {
    const observer = new MutationObserver(check);
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("H5P did not create its card controls."));
    }, 15_000);

    function cleanup() {
      observer.disconnect();
      clearTimeout(timeout);
      iframe.removeEventListener("load", observe);
      signal.removeEventListener("abort", abort);
    }

    function abort() {
      cleanup();
      reject(new DOMException("H5P loading was cancelled.", "AbortError"));
    }

    function check() {
      const doc = iframe.contentDocument;
      const card = doc?.querySelector(".h5p-dialogcards-card-content");
      const button = doc?.querySelector<HTMLButtonElement>(".h5p-dialogcards-turn");
      const text = doc?.querySelector<HTMLElement>(".h5p-dialogcards-card-text-area");
      if (card && button && text) {
        cleanup();
        resolve({ card, button, text });
      }
    }

    function observe() {
      observer.disconnect();
      const doc = iframe.contentDocument;
      if (doc) observer.observe(doc, { childList: true, subtree: true });
      check();
    }

    iframe.addEventListener("load", observe);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
    else observe();
  });
}

export function H5PCard({ front, frontAlt, back }: H5PCardContent) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setFailed(false);
    const controller = new AbortController();
    let disposed = false;
    let restoreTabIndex: ReturnType<typeof setTimeout> | undefined;
    const mount = document.createElement("div");
    container.appendChild(mount);
    const key = getH5PCardKey({ front, frontAlt, back });

    async function loadCard() {
      try {
        const { H5P } = await import("h5p-standalone");
        if (disposed) return;

        const aborted = new Promise<never>((_, reject) => {
          controller.signal.addEventListener("abort", () => {
            reject(new DOMException("H5P loading was cancelled.", "AbortError"));
          }, { once: true });
        });
        await Promise.race([new H5P(mount, {
          id: `h5p-${instanceId}`,
          h5pJsonPath: `${import.meta.env.BASE_URL}h5p/dialog-cards`,
          contentJsonPath: `${import.meta.env.BASE_URL}h5p/generated/${key}`,
          frameJs,
          frameCss,
          customCss: [h5pCss],
          assetsRequestFetchOptions: {
            credentials: "same-origin",
            signal: controller.signal,
          },
        }), aborted]);
        if (disposed) return;

        const iframe = mount.querySelector("iframe");
        if (!iframe) throw new Error("H5P did not create its player frame.");
        iframe.title = `${frontAlt} interactive card`;

        const { card, button, text } = await waitForCardControls(iframe, controller.signal);
        if (disposed) return;

        const tabIndex = text.getAttribute("tabindex");
        const turnOnHover = (event: PointerEvent, showBack: boolean) => {
          if (event.pointerType === "touch" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
          if (card.classList.contains("h5p-dialogcards-turned") === showBack) return;

          // H5P focuses the text after turning; hovering should not move keyboard focus.
          text.removeAttribute("tabindex");
          clearTimeout(restoreTabIndex);
          button.click();
          restoreTabIndex = setTimeout(() => {
            if (tabIndex !== null) text.setAttribute("tabindex", tabIndex);
          }, 250);
        };
        iframe.addEventListener("pointerenter", (event) => turnOnHover(event, true), { signal: controller.signal });
        iframe.addEventListener("pointerleave", (event) => turnOnHover(event, false), { signal: controller.signal });
        iframe.contentDocument?.documentElement.classList.add("h5p-hover-enabled");
      } catch (error: unknown) {
        if (disposed) return;
        console.error("Failed to load the H5P activity:", error);
        setFailed(true);
      }
    }

    queueH5PInitialization(loadCard);
    return () => {
      disposed = true;
      controller.abort();
      clearTimeout(restoreTabIndex);
      mount.remove();
    };
  }, [front, frontAlt, back, instanceId]);

  return (
    <div className="h5p-trial">
      {failed ? <p role="alert">The interactive cards could not be loaded.</p> : null}
      <div ref={containerRef} />
    </div>
  );
}
