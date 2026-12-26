import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Maximize2, Play, RotateCcw, X } from "lucide-react";
import { siteUrl } from "../data/seo";
import type { PortfolioProject } from "../types";
import Picture from "./Picture";

const neverChanges = () => () => {};

export default function LivePreview({
  project,
}: {
  project: PortfolioProject;
}) {
  const preview = project.preview;
  const frame = useRef<HTMLIFrameElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (window.location.hash === "#live-preview") setActive(true);
  }, []);
  const [instance, setInstance] = useState(0);
  const [error, setError] = useState("");
  // Built pages show the public address; the browser swaps in its own once loaded.
  const base = useSyncExternalStore(neverChanges, () => window.location.origin, () => siteUrl);
  if (!preview) return null;
  const here = new URL(base);
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(
    here.hostname,
  );
  const source = isLocal && preview.localSrc ? preview.localSrc : preview.src;
  const address = new URL(source ?? preview.url, here).href;
  const sandbox = preview.isolated
    ? "allow-scripts allow-downloads"
    : "allow-scripts allow-same-origin allow-forms allow-popups allow-downloads";

  async function expand() {
    try {
      await frame.current?.requestFullscreen();
    } catch {
      setError(
        "Fullscreen is unavailable in this browser. You can open the project in a new tab.",
      );
    }
  }
  return (
    <section
      id="live-preview"
      className="live-preview"
      aria-label={`${project.title} interactive preview`}
    >
      <header className="preview-heading">
        <div>
          <p className="eyebrow">
            {isLocal && preview.localSrc
              ? "Local interactive preview"
              : "Interactive preview"}
          </p>
          <h2>{preview.label}</h2>
        </div>
        <a
          className="button-primary project-launch-button"
          href={address}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in new tab
          <ArrowUpRight size={20} aria-hidden="true" />
        </a>
      </header>
      <div className="preview-window">
        <div className="preview-toolbar">
          <span className="preview-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="preview-address">{address}</span>
          {active && source && (
            <div className="preview-controls">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setInstance((value) => value + 1);
                }}
                aria-label="Reload preview"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={expand}
                aria-label="Expand preview"
              >
                <Maximize2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setActive(false);
                  setError("");
                }}
                aria-label="Close preview"
              >
                <X size={15} />
              </button>
            </div>
          )}
        </div>
        {active && source ? (
          <iframe
            key={instance}
            ref={frame}
            src={source}
            title={`${project.title} live preview`}
            sandbox={sandbox}
            allow="fullscreen; gamepad"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onError={() =>
              setError(
                "The preview could not load. Open the project in a new tab to continue.",
              )
            }
          />
        ) : (
          <div className="preview-poster">
            {project.media && (
              <Picture src={project.media.src} alt="" sizes="(max-width: 760px) 92vw, 1200px" loading="lazy" />
            )}
            <div className="preview-launch">
              {source ? (
                <>
                  <button
                    type="button"
                    className="button-primary"
                    onClick={() => setActive(true)}
                  >
                    <Play size={17} aria-hidden="true" />
                    {preview.label}
                  </button>
                  <p>Loads when you’re ready. Use fullscreen for more room.</p>
                </>
              ) : (
                <>
                  <a
                    href={address}
                    className="button-primary"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {preview.label}
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </a>
                  <p>This live project opens on its own website.</p>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      {error && (
        <p className="preview-message" role="status">
          {error}
        </p>
      )}
      <div className="preview-help">
        <div>
          <h3>Want more room?</h3>
          <p>Open the full project in its own tab. You can also use this if the preview doesn’t load.</p>
        </div>
        <a className="button-primary project-launch-button" href={address} target="_blank" rel="noopener noreferrer">
          Open in new tab
          <ArrowUpRight size={20} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
