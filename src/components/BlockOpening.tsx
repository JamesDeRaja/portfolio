import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Pause, Play } from "lucide-react";
import { resumeHref } from "../data/portfolio";
import { openingFacts, sentCaption } from "../data/opening";
import { ownFact, readWords } from "../utils/ownWords";
import { useBlockScene } from "../utils/useBlockScene";
import SoundButton from "./SoundButton";

/** Matches the step-fill animation in home.css. */
const HOLD_MS = 4800;
/** Behind the loading pixels there is time to wait for the typeface. */
const FONT_PATIENCE_MS = 1800;
/** Matches the fade of .is-met in home.css. */
const FADE_MS = 240;
/** The wall is fully open this far into the scroll, as the next section settles. */
const OPEN_BY = 1;

/**
 * Thousands of loose blocks that spell the name, then the numbers. Tap to smash them into
 * the next one, drag to push through them, hold to gather them up and let go, or scroll to
 * fly through the wall into the page behind it.
 */
export default function BlockOpening() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState("");
  // Coming from another page, that page's pixels form the name, so the blocks leave it standing.
  const [arrived, setArrived] = useState(false);
  // On a first visit, pixels were already spelling the name while the page loaded.
  const [met, setMet] = useState(false);
  const runway = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const shown = useRef("");
  const origin = useRef<{ at: [number, number]; power: number } | null>(null);

  // Somebody's own words, from a link they were sent, come before the name.
  const facts = sent ? [ownFact(sent, sentCaption), ...openingFacts] : openingFacts;
  const fact = facts[index];
  const next = () => setIndex((value) => (value + 1) % facts.length);

  useEffect(() => {
    setSent(readWords(window.location.search));
    setArrived("rippling" in document.documentElement.dataset);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  const { stage, still, live, drawn, holding } = useBlockScene({
    host: view,
    surface: canvas,
    panel,
    words: fact,
    dive: (host) => {
      const track = runway.current;
      if (!track) return 0;
      const passed = host.getBoundingClientRect().top - track.getBoundingClientRect().top;
      return passed / (host.clientHeight * OPEN_BY);
    },
    onSmash(at, power) {
      origin.current = { at, power };
      setTouched(true);
      next();
    },
    patience: typeof window !== "undefined" && window.loadingPixels ? FONT_PATIENCE_MS : undefined,
    meet: (wall) =>
      window.loadingPixels?.meet(wall.places()).then(() => {
        setMet(true);
        window.setTimeout(() => window.loadingPixels?.leave(), FADE_MS + 60);
      }),
    onFail: () => window.loadingPixels?.leave(),
    onStart: (wall) => {
      // The blow lands once the real blocks have fully taken over.
      if (window.loadingPixels) window.setTimeout(() => stage.current?.strike(), FADE_MS);
      else if (!arrived) wall.show(fact, [0, 0.25], 1);
    },
  });

  useEffect(() => {
    const before = shown.current;
    shown.current = fact.id;
    if (!before || before === fact.id) return;
    stage.current?.show(fact, origin.current?.at, origin.current?.power);
    origin.current = null;
    if (still.current) {
      stage.current?.settle();
      stage.current?.draw(0);
    }
  }, [fact, stage, still]);

  // Scrolled past before it was ready, or left for another page: nothing to hand over.
  useEffect(() => {
    if (drawn && !met) window.loadingPixels?.leave();
  }, [drawn, met]);
  useEffect(() => () => window.loadingPixels?.leave(), []);

  const count = facts.length;
  useEffect(() => {
    if (!playing || !live || !drawn || holding) return;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % count), HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [index, count, playing, live, drawn, holding]);

  return (
    <section
      ref={runway}
      className={`opening fact-${fact.id}${drawn ? " is-live" : ""}${arrived ? " is-arrived" : ""}${met ? " is-met" : ""}${playing && live && drawn && !holding ? " is-playing" : ""}`}
      aria-labelledby="intro-title"
    >
      <div ref={view} className="opening-view">
        {/* On screen before any script runs, and all there is without WebGL. */}
        <div className="opening-type" aria-hidden="true">
          {fact.lines.map((line) => (
            <svg
              key={line}
              viewBox="0 0 100 28"
              preserveAspectRatio="none"
              style={{ height: `calc(var(--type-width) * ${(2.1 / line.length).toFixed(3)})` }}
            >
              <text y="27.7" textLength="100" lengthAdjust="spacingAndGlyphs">
                {line}
              </text>
            </svg>
          ))}
        </div>
        {/* Drawn by src/loading/start.ts before the rest of the page has loaded. */}
        <canvas className="opening-pixels" aria-hidden="true" />
        <canvas ref={canvas} className="opening-stage" aria-hidden="true" />
        <div ref={panel} className="opening-panel">
          <div className="portfolio-container">
            <p className="opening-caption" key={fact.id}>
              {fact.caption}
            </p>
            <div className="opening-row">
              <h1 id="intro-title">
                James De Raja <span>Senior Unity, XR and performance engineer</span>
              </h1>
              <div className="opening-actions">
                <a href="#case-studies" className="button-primary">
                  See my work
                  <ArrowDown size={18} aria-hidden="true" />
                </a>
                <a href={resumeHref} className="opening-resume">
                  Resume
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="opening-controls">
              <button
                type="button"
                className="opening-pause"
                onClick={() => setPlaying((value) => !value)}
                aria-label={playing ? "Pause the opening" : "Play the opening"}
              >
                {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              </button>
              {facts.map((item, position) => (
                <button
                  key={item.id}
                  type="button"
                  className="opening-step"
                  aria-label={`${item.lines.join(" ")}, ${item.caption}`}
                  aria-pressed={position === index}
                  onClick={() => {
                    setTouched(true);
                    setIndex(position);
                  }}
                />
              ))}
              {touched ? (
                <a href="#your-name" className="opening-hint is-link">
                  Try your name
                </a>
              ) : (
                <span className="opening-hint">Tap or hold</span>
              )}
              <SoundButton />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
