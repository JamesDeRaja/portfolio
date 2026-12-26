import { useEffect, useRef, useState, type RefObject } from "react";
import { buzz, sound } from "../utils/feedback";
import { formOnScroll } from "../utils/formOnScroll";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Elements that come together out of pixels as the reader scrolls. Kept as selectors
// so pages get the behavior without every component opting in.
const formingSelector = [
  ".profile-portrait",
  ".profile-copy > *",
  ".home-heading > *",
  ".scale-intro h2",
  ".section-heading",
  ".contact-panel h2",
  ".ledger-controls",
  ".ledger-entry",
  ".study-copy > *",
  ".black-hole-view",
  ".hero-line",
  ".hero-meter",
  ".scale-intro > p",
  ".experience-meta",
  ".contact-description",
  ".contact-email",
  ".experience-record",
  ".study-image",
  ".game-tile",
  ".impact > div",
  ".role-list li",
  ".area-link",
  ".scale-method article",
  ".section-introduction",
  ".project-card",
  ".story-row",
  ".project-evidence > div",
  ".project-flow li",
  ".detail-media",
  ".metrics-grid > div",
  ".discipline-intro",
  ".related-projects",
  ".up-next",
  ".process-list li",
  ".experiment-grid > a",
  ".related-banner",
  ".ledger-note",
  ".home-section > .text-link",
  ".discovery-browse",
  ".reading-guide",
  ".project-brief > div",
  ".project-memberships",
  ".pending-project",
  ".preview-heading",
  ".legacy-content section",
  ".legacy-content .glass-card",
  ".legacy-content figure",
].join(",");

/** Forms the page's elements from pixels as they scroll in, and back into pixels as they scroll out. */
export function usePixelForming(routeKey: string, layer: RefObject<HTMLElement>) {
  useEffect(() => {
    const root = document.querySelector("main");
    if (!root || prefersReducedMotion()) return;
    return formOnScroll(root, layer.current, formingSelector);
  }, [routeKey, layer]);
}

/** Cards light up under the pointer: sets --mx/--my for a CSS radial highlight. */
export function useSpotlight() {
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest<HTMLElement>(
        ".project-card, .up-next, .experiment-grid > a, .legacy-content .glass-card",
      );
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      target.style.setProperty("--my", `${event.clientY - rect.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
}

const PROGRESS_BLOCKS = 24;

/** The page's length as a row of blocks, laid one by one as the reader goes. */
export function ScrollProgress() {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const blocks = Array.from(row.current?.children ?? []);
    let frame = 0;
    let laid = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const next = max > 0 ? Math.round((window.scrollY / max) * PROGRESS_BLOCKS) : 0;
      if (next === laid) return;
      blocks.forEach((block, i) => block.classList.toggle("is-laid", i < next));
      if (sound()) {
        sound()?.tick(next / PROGRESS_BLOCKS);
        buzz(5);
      }
      laid = next;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div ref={row} className="scroll-progress" aria-hidden="true">
      {Array.from({ length: PROGRESS_BLOCKS }, (_, i) => (
        <i key={i} style={{ backgroundPosition: `${(i / (PROGRESS_BLOCKS - 1)) * 100}% 0` }} />
      ))}
    </div>
  );
}

/**
 * A live estimate derived from the published 5M+/day figure, so visitors can
 * feel the rate rather than read a static number.
 */
export function LiveExecutions({ perDay }: { perDay: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const opened = performance.now();
    const perMs = perDay / 86_400_000;
    const id = window.setInterval(
      () => setCount(Math.floor((performance.now() - opened) * perMs)),
      prefersReducedMotion() ? 1000 : 90,
    );
    return () => window.clearInterval(id);
  }, [perDay]);
  return (
    <p className="live-executions">
      <span className="live-dot" aria-hidden="true" />
      <span className="live-executions-summary">
        <strong aria-live="off">{count.toLocaleString("en-US")}</strong>
        <span>Zoho CRM workflow runs since you opened this page</span>
      </span>
      <small>
        Estimated from the 5M+/day rate · ~{Math.round(perDay / 86_400)} every
        second
      </small>
    </p>
  );
}

/** Bar length at which the shared heat scale reaches its hottest colour. */
const BAR_HEAT_MS = 40;

/** Frame-time bars against the 60 fps budget. */
export function FrameBudget({
  rows,
  budget = 16.7,
  scale = 52,
}: {
  rows: { label: string; ms: number }[];
  budget?: number;
  scale?: number;
}) {
  return (
    <div
      className="frame-budget"
      role="img"
      aria-label={`Frame time: ${rows
        .map((row) => `${row.label} ${row.ms} ms`)
        .join(", ")}. 60 fps budget is ${budget} ms.`}
    >
      <span
        className="frame-budget-line"
        style={{
          left: `calc(var(--label-w) + (100% - var(--label-w)) * ${budget / scale})`,
        }}
      >
        <span>60 fps · {budget} ms</span>
      </span>
      {rows.map((row) => (
        <div className="frame-budget-row" key={row.label}>
          <span>{row.label}</span>
          <div>
            <i
              style={{
                width: `${(row.ms / scale) * 100}%`,
                backgroundSize: `${(BAR_HEAT_MS / row.ms) * 100}% 100%`,
              }}
            />
            <b>{row.ms} ms</b>
          </div>
        </div>
      ))}
    </div>
  );
}
