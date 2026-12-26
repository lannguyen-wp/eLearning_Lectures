import { useEffect, useId, useRef, useState } from "react";
import frameJs from "h5p-standalone/dist/frame.bundle.js?url";
import frameCss from "h5p-standalone/dist/styles/h5p.css?url";
import h5pCss from "../components/css/style-h5p.css?url";
import { queueH5PInitialization } from "./h5pInitialization";

function labelSliderButtons(iframe: HTMLIFrameElement, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const observer = new MutationObserver(check);
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("H5P did not create its slider controls."));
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
      const buttons = doc?.querySelectorAll<HTMLButtonElement>(".h5p-image-slider-progress-button");
      if (!doc || !buttons || buttons.length !== 2) return;
      ["Distance", "k-Nearest Neighbors"].forEach((label, index) => {
        buttons[index].textContent = label;
        buttons[index].setAttribute("aria-label", label);
        buttons[index].setAttribute(
          "aria-current",
          String(buttons[index].parentElement?.classList.contains("h5p-image-slider-current-progress-element") ?? false)
        );
      });
      doc.documentElement.classList.add("h5p-neighborhood-slider");
      cleanup();
      resolve();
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

export function H5PNeighborhood() {
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const controller = new AbortController();
    const mount = document.createElement("div");
    container.appendChild(mount);
    let disposed = false;
    setFailed(false);

    async function load() {
      try {
        const { H5P } = await import("h5p-standalone");
        if (disposed) return;
        const aborted = new Promise<never>((_, reject) => {
          controller.signal.addEventListener("abort", () => {
            reject(new DOMException("H5P loading was cancelled.", "AbortError"));
          }, { once: true });
        });
        const path = `${import.meta.env.BASE_URL}h5p/neighborhood/slider`;
        await Promise.race([new H5P(mount, {
          id: `h5p-${instanceId}`,
          h5pJsonPath: path,
          contentJsonPath: `${path}/content`,
          librariesPath: `${import.meta.env.BASE_URL}h5p/libraries`,
          frameJs,
          frameCss,
          customCss: [h5pCss],
          assetsRequestFetchOptions: { credentials: "same-origin", signal: controller.signal },
        }), aborted]);
        if (disposed) return;
        const iframe = mount.querySelector("iframe");
        if (!iframe) throw new Error("H5P did not create its player frame.");
        iframe.title = "Spatial neighborhood: Image Slider";
        await labelSliderButtons(iframe, controller.signal);
      } catch (error: unknown) {
        if (disposed) return;
        console.error("Failed to load the H5P activity:", error);
        setFailed(true);
      }
    }

    queueH5PInitialization(load);
    return () => {
      disposed = true;
      controller.abort();
      mount.remove();
    };
  }, [instanceId]);

  return (
    <section className="h5p-neighborhood" aria-label="Spatial neighborhood image slider">
      <p className="slide-activity-instruction">Select a method to see its neighbors.</p>
      <div className="h5p-neighborhood-player h5p-neighborhood-player--slider">
        {failed ? <p role="alert">The activity could not be loaded.</p> : null}
        <div ref={containerRef} />
      </div>
    </section>
  );
}
