import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { BLOCK_COUNT, createBlockField, type DrawMode } from "../utils/blockField";
import { CARD_PAPER, createResultCard, describeTimings, type DrawTimings } from "../utils/resultCard";
import { breathe } from "../utils/breathe";
import { formingZone } from "../utils/formingZone";
import { turbo } from "../utils/turbo";
import { siteUrl } from "../data/seo";
import { useInView } from "../utils/useInView";
import ShareButton from "./ShareButton";

const BUDGET_MS = 16.7;
const GRAPH_MAX_MS = 20;
const SAMPLES = 60;
/** Measuring stalls the page until the GPU is done, so only some frames pay for it. */
const MEASURE_EVERY = 3;
/** Measurements after a switch before the result counts. */
const SETTLED = 20;

function readPaper(): [number, number, number] {
  const hex = getComputedStyle(document.documentElement)
    .getPropertyValue("--paper")
    .trim()
    .slice(1);
  const value = parseInt(hex, 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function drawGraph(canvas: HTMLCanvasElement, samples: number[]) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const { width, height } = canvas;
  const step = width / SAMPLES;
  context.clearRect(0, 0, width, height);
  samples.forEach((ms, index) => {
    const share = Math.min(1, ms / GRAPH_MAX_MS);
    const bar = Math.max(3, share * height);
    context.fillStyle = turbo(0.16 + share * 0.76);
    context.fillRect((SAMPLES - samples.length + index) * step, height - bar, step - 2, bar);
  });
}

/**
 * The speed test: 10,000 blocks drawn on the visitor's own device, either
 * as one instanced call or one call each, with the measured cost alongside.
 */
export default function DrawCallDemo() {
  const [mode, setMode] = useState<DrawMode>("instanced");
  const [supported, setSupported] = useState(true);
  // Set up a screen ahead: late enough not to compete with the opening, early enough to be ready.
  const [section, near] = useInView<HTMLElement>(0, "100% 0px");
  const canvas = useRef<HTMLCanvasElement>(null);
  const graph = useRef<HTMLCanvasElement>(null);
  const drawTime = useRef<HTMLElement>(null);
  const frameRate = useRef<HTMLElement>(null);
  const modeRef = useRef<DrawMode>(mode);
  const redraw = useRef<() => void>(() => {});
  const paint = useRef<(dark: boolean) => void>(() => {});
  const [result, setResult] = useState<DrawTimings | null>(null);

  useEffect(() => {
    modeRef.current = mode;
    redraw.current();
  }, [mode]);

  useEffect(() => {
    const host = section.current;
    const surface = canvas.current;
    const plot = graph.current;
    if (!near || !host || !surface || !plot) return;
    const field = createBlockField(surface);
    if (!field) {
      setSupported(false);
      return;
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const samples: number[] = [];
    let frame = 0;
    let onScreen = true;
    let seconds = 12;
    let previous = 0;
    let interval = 0;
    let count = 0;
    let lastReadout = 0;
    let measured: DrawMode = modeRef.current;
    let sinceSwitch = 0;
    const timings: Partial<DrawTimings> = {};

    /** Not part of what is measured: the bottom of the scene comes together as it scrolls in. */
    const form = () => {
      if (motion.matches) return;
      const zone = formingZone();
      field.dissolve({ ...zone, front: zone.front - surface.getBoundingClientRect().top });
    };
    const measure = () => {
      samples.push(field.measure(seconds, modeRef.current));
      if (samples.length > SAMPLES) samples.shift();
      drawGraph(plot, samples);
    };
    const median = () => {
      const recent = samples.slice(-9).sort((a, b) => a - b);
      return recent[Math.floor(recent.length / 2)];
    };
    const record = () => {
      timings[modeRef.current] = median();
      const { instanced, separate } = timings;
      if (instanced && separate) setResult({ instanced, separate });
    };
    const readout = (rate: string) => {
      if (drawTime.current) drawTime.current.textContent = `${median().toFixed(1)} ms`;
      if (frameRate.current) frameRate.current.textContent = rate;
    };
    const redraw = () => {
      field.draw(seconds, "instanced");
      form();
    };
    const tick = (time: number) => {
      const elapsed = previous ? time - previous : 0;
      previous = time;
      seconds += Math.min(elapsed, 50) / 1000;
      if (measured !== modeRef.current) {
        measured = modeRef.current;
        sinceSwitch = 0;
      }
      if (count++ % MEASURE_EVERY === 0) {
        measure();
        if (++sinceSwitch === SETTLED) record();
      } else field.draw(seconds, modeRef.current);
      form();
      if (elapsed) interval = interval ? interval * 0.92 + elapsed * 0.08 : elapsed;
      if (interval && time - lastReadout > 250) {
        lastReadout = time;
        readout(`${Math.round(1000 / interval)} fps`);
      }
      frame = requestAnimationFrame(tick);
    };
    /** With reduced motion the scene holds still, but each switch is still measured. */
    const still = () => {
      if (!motion.matches) return;
      samples.length = 0;
      for (let i = 0; i < 9; i++) measure();
      readout("Paused");
      record();
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      interval = 0;
      if (motion.matches) still();
      else if (onScreen && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const stop = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      setSupported(false);
    };
    const toClip = (event: PointerEvent): [number, number] => {
      const box = surface.getBoundingClientRect();
      return [
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      ];
    };
    const onMove = (event: PointerEvent) => field.point(toClip(event));
    const onLeave = () => field.point(null);
    const onDown = (event: PointerEvent) => {
      if ((event.target as Element).closest("a, button, .hero-meter")) return;
      field.wave(toClip(event));
    };

    // Painting here as well as in the loop means the scene is never blank while
    // the page waits for its first animation frame.
    const repaint = () => {
      field.setPaper(readPaper());
      field.resize();
      if (motion.matches) still();
      else {
        field.draw(seconds, "instanced");
        form();
      }
    };
    const resizes = new ResizeObserver(repaint);
    const themes = new MutationObserver(repaint);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });

    redraw.current = still;
    paint.current = (dark) => {
      field.setPaper(dark ? CARD_PAPER : readPaper());
      field.draw(seconds, "instanced");
    };
    let gone = false;
    void breathe().then(() => {
      if (gone) return;
      repaint();
      resizes.observe(surface);
      themes.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      visibility.observe(host);
    });
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    surface.addEventListener("webglcontextlost", stop);
    surface.addEventListener("redraw", redraw);
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      redraw.current = () => {};
      paint.current = () => {};
      resizes.disconnect();
      themes.disconnect();
      visibility.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      surface.removeEventListener("webglcontextlost", stop);
      surface.removeEventListener("redraw", redraw);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
      field.dispose();
    };
  }, [near, section]);

  const resultImage = async () => {
    if (!canvas.current || !result) return null;
    // The card is always dark. It copies the scene straight away, so the page
    // is back in its own theme before the next frame is shown.
    paint.current(true);
    const card = createResultCard(canvas.current, result);
    paint.current(false);
    return card;
  };

  const blocks = BLOCK_COUNT.toLocaleString("en-US");
  return (
    <section ref={section} className="hero" id="speed-test" aria-labelledby="speed-title">
      <canvas ref={canvas} className="hero-field" aria-hidden="true" hidden={!supported} />
      <div className="portfolio-container hero-inner">
        <h2 id="speed-title">
          <span className="hero-line">10,000 blocks.</span>
          <span className="hero-line">Your device. Go.</span>
        </h2>
        {supported && (
          <div className="hero-meter">
            <p>
              {result ? (
                <>
                  On your device, one draw call is <strong>{describeTimings(result)}</strong>:{" "}
                  {result.instanced.toFixed(1)} ms against {result.separate.toFixed(1)} ms.
                </>
              ) : (
                <>
                  You’re rendering <strong>{blocks} blocks</strong> right now. Draw them one by one
                  and watch the time climb.
                </>
              )}
            </p>
            <div className="mode-switch" role="group" aria-label="How the blocks are drawn">
              <button type="button" aria-pressed={mode === "instanced"} onClick={() => setMode("instanced")}>
                All at once
              </button>
              <button type="button" aria-pressed={mode === "separate"} onClick={() => setMode("separate")}>
                One by one
              </button>
            </div>
            <div className="meter-graph" aria-hidden="true">
              <canvas ref={graph} width={SAMPLES * 8} height={120} />
              <span style={{ bottom: `${(BUDGET_MS / GRAPH_MAX_MS) * 100}%` }}>60 fps budget, {BUDGET_MS} ms</span>
            </div>
            <dl>
              <div>
                <dt>Draw calls</dt>
                <dd>{mode === "instanced" ? "1" : blocks}</dd>
              </div>
              <div>
                <dt>Time to draw</dt>
                <dd ref={drawTime}>–</dd>
              </div>
              <div>
                <dt>Frame rate</dt>
                <dd ref={frameRate}>–</dd>
              </div>
            </dl>
            <div className="meter-actions">
              <Link to="/lab/instancing" className="text-link">
                In Unity: 15.03 to 7.33 ms
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {result && (
                <ShareButton
                  label="Share result"
                  title="10,000 blocks, drawn live"
                  text={`My device draws 10,000 blocks in ${result.instanced.toFixed(1)} ms with one draw call and ${result.separate.toFixed(1)} ms with 10,000. What does yours do?`}
                  url={`${siteUrl}/#speed-test`}
                  image={resultImage}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
