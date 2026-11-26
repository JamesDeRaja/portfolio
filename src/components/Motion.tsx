import { useEffect, useRef, useState } from "react";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Elements that fade/rise into view as the reader scrolls. Kept as selectors so
// pages get the behavior without every component opting in.
const revealSelector = [
  ".section-heading",
  ".section-introduction",
  ".project-card",
  ".hiring-impact > div",
  ".method-intro",
  ".method-step",
  ".role-card",
  ".experience-record",
  ".area-link",
  ".evidence-spread",
  ".architecture-strip",
  ".story-row",
  ".project-evidence > div",
  ".project-flow li",
  ".detail-media",
  ".contact-panel > div",
  ".metrics-grid > div",
  ".discipline-intro",
  ".related-projects",
  ".up-next",
  ".process-list li",
  ".experiment-grid > a",
  ".related-banner",
  ".legacy-content section",
  ".legacy-content .glass-card",
  ".legacy-content figure",
].join(",");

/** Observes revealable elements on each route and marks them visible once in view. */
export function useScrollReveal(routeKey: string) {
  useEffect(() => {
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) return;
    const root = document.querySelector("main");
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const observed = new WeakSet<Element>();
    const register = () => {
      root.querySelectorAll<HTMLElement>(revealSelector).forEach((el) => {
        if (
          observed.has(el) ||
          el.classList.contains("is-visible") ||
          // Leave framer-motion's own animations alone, and avoid nested reveals.
          el.closest("[style*='opacity']") ||
          el.parentElement?.closest(".reveal")
        )
          return;
        observed.add(el);
        const siblings = el.parentElement
          ? Array.from(el.parentElement.children)
          : [];
        el.style.setProperty(
          "--reveal-delay",
          `${Math.min(siblings.indexOf(el), 5) * 80}ms`,
        );
        el.classList.add("reveal");
        observer.observe(el);
      });
    };
    register();
    // Lazy content (previews, galleries) can mount after the route renders.
    const mutations = new MutationObserver(register);
    mutations.observe(root, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [routeKey]);
}

/** Cards light up under the pointer: sets --mx/--my for a CSS radial highlight. */
export function useSpotlight() {
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest<HTMLElement>(
        ".project-card, .role-card, .area-link, .architecture-strip, .up-next, .experiment-grid > a, .legacy-content .glass-card",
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

export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      bar.current?.style.setProperty("transform", `scaleX(${progress})`);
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
  return <div ref={bar} className="scroll-progress" aria-hidden="true" />;
}

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, inView] as const;
}

/**
 * Counts the leading number of a metric ("8,000+", "5M+", "5 of top 10") up
 * from zero once it scrolls into view. Screen readers get the final value.
 */
export function CountUpMetric({ value }: { value: string }) {
  // Ranges like "40 → 9.4 ms" stay static so they never show a wrong pairing.
  const match = value.includes("→") ? null : value.match(/^([\d,.]+)(.*)$/);
  const target = match ? Number(match[1].replace(/,/g, "")) : NaN;
  const decimals = match?.[1].includes(".")
    ? match[1].split(".")[1].length
    : 0;
  const grouped = Boolean(match?.[1].includes(","));
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [current, setCurrent] = useState(target);

  useEffect(() => {
    if (!inView || Number.isNaN(target) || prefersReducedMotion()) return;
    const duration = 1400;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min((now - start) / duration, 1);
      setCurrent(target * (1 - Math.pow(1 - t, 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    setCurrent(0);
    return () => cancelAnimationFrame(frame);
  }, [inView, target]);

  if (!match) return <>{value}</>;
  const shown = grouped
    ? Math.round(current).toLocaleString("en-US")
    : current.toFixed(decimals);
  return (
    <span ref={ref} className="count-up">
      <span aria-hidden="true">
        {shown}
        {match[2]}
      </span>
      <span className="sr-only">{value}</span>
    </span>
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

/** Frame-time bars against the 60 fps budget, animated in when visible. */
export function FrameBudget({
  rows,
  budget = 16.7,
  scale = 52,
}: {
  rows: { label: string; ms: number }[];
  budget?: number;
  scale?: number;
}) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`frame-budget${inView ? " is-visible" : ""}`}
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
      {rows.map((row, i) => (
        <div className="frame-budget-row" key={row.label}>
          <span>{row.label}</span>
          <div>
            <i
              className={row.ms > budget ? "over" : "under"}
              style={{
                width: `${(row.ms / scale) * 100}%`,
                transitionDelay: `${i * 250}ms`,
              }}
            />
            <b>{row.ms} ms</b>
          </div>
        </div>
      ))}
    </div>
  );
}
