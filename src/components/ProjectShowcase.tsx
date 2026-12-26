import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";
import type { PortfolioProject } from "../types";
import { projectHref } from "../data/portfolio";
import { buzz, sound } from "../utils/feedback";
import { pictureSizes } from "../utils/pictureSizes";
import { swapInPixels } from "../utils/pixelSwap";
import Picture from "./Picture";

/** Longest a change waits for the next picture. */
const PICTURE_MS = 500;
/** How wide the picture of the chosen game is shown. */
const SPOTLIGHT = "(max-width: 640px) 92vw, (max-width: 1400px) 66vw, 900px";

export default function ProjectShowcase({ projects }: { projects: PortfolioProject[] }) {
  const games = projects.filter((project) => project.media && project.categories.includes("games"));
  const [selectedSlug, setSelectedSlug] = useState("castlewar");
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const selected = games.find((project) => project.slug === selectedSlug) ?? games[0];
  const selectedIndex = games.findIndex((project) => project.slug === selected?.slug);
  const feature = useRef<HTMLDivElement>(null);
  /** The latest picture asked for, which wins when somebody taps quickly. */
  const wanted = useRef<HTMLImageElement>();
  const gameSlugs = games.map((project) => project.slug).join(",");
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  /** The game on show breaks into pixels, which settle as the next one. */
  const show = useCallback(async (slug: string, from: [number, number], tapped: boolean) => {
    const picture = new Image();
    wanted.current = picture;
    const src = projects.find((project) => project.slug === slug)?.media?.src ?? "";
    // The same copy the page is about to show.
    picture.sizes = SPOTLIGHT;
    picture.srcset = pictureSizes(src) ?? "";
    picture.src = src;
    await Promise.race([picture.decode().catch(() => undefined), new Promise((resolve) => window.setTimeout(resolve, PICTURE_MS))]);
    if (wanted.current !== picture || !feature.current) return;
    if (tapped) {
      buzz(10);
      sound()?.burst(0.25);
    }
    swapInPixels(feature.current, () => flushSync(() => setSelectedSlug(slug)), { from, tapped });
  }, [projects]);
  useEffect(() => {
    if (paused || hovered || focused || reducedMotion || !gameSlugs) return;
    const slugs = gameSlugs.split(",");
    const timer = window.setInterval(() => {
      const box = feature.current?.getBoundingClientRect();
      // Only while somebody can see it, so the page never shifts under a reader further down.
      if (document.hidden || !box || box.bottom < 120 || box.top > window.innerHeight) return;
      const next = slugs[(slugs.indexOf(selectedSlug) + 1) % slugs.length];
      void show(next, [box.right, box.top + box.height / 2], false);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, hovered, focused, reducedMotion, gameSlugs, selectedSlug, show]);
  if (!selected) return null;
  const choose = (slug: string) => (event: MouseEvent<HTMLElement>) => {
    if (slug === selected.slug) return;
    const box = event.currentTarget.getBoundingClientRect();
    void show(slug, [box.left + box.width / 2, box.top + box.height / 2], true);
  };
  const launch = selected.links?.[0];
  const controls = (
<div className="discovery-stepper">
            <button type="button" aria-label="Previous game" onClick={choose(games[(selectedIndex - 1 + games.length) % games.length].slug)}><ArrowLeft size={18} /></button>
            <span>{selectedIndex + 1} / {games.length}</span>
            <button type="button" aria-label={paused || reducedMotion ? "Start automatic rotation" : "Pause automatic rotation"} onClick={() => { setPaused(!(paused || reducedMotion)); setReducedMotion(false); }}>{paused || reducedMotion ? <Play size={16} /> : <Pause size={16} />}</button>
            <button type="button" aria-label="Next game" onClick={choose(games[(selectedIndex + 1) % games.length].slug)}><ArrowRight size={18} /></button>
          </div>
  );
  return (
    <section className="discovery-showcase" aria-labelledby="discovery-title" aria-roledescription="carousel">
      <header className="discovery-heading">
        <div><p className="eyebrow">James De Raja / Games</p><h1 id="discovery-title">Find your next favourite.</h1></div>
        <p>A little strategy. A little chaos. A whole lot to play.</p>
      </header>
      <div className="discovery-stage" onMouseEnter={() => { if (window.matchMedia("(hover: hover)").matches) setHovered(true); }} onMouseLeave={() => setHovered(false)} onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
        <div className="swap-frame">
        <div ref={feature} className="discovery-feature" id="selected-project" aria-live={paused ? "polite" : "off"} aria-atomic="true">
          <Link to={projectHref(selected)} className="discovery-art" aria-label={`Explore ${selected.title}`}>
            {selected.media && <Picture key={selected.slug} src={selected.media.src} alt={selected.media.alt} sizes={SPOTLIGHT} width="1280" height="720" fetchPriority="high" />}
          </Link>
          <div className="discovery-mobile-controls">{controls}</div>
          <div className="discovery-copy">
            <p className="eyebrow">In the spotlight / {selected.tags.slice(1).join(" · ")}</p>
            <h2>{selected.title}</h2><p>{selected.summary}</p>
            <div className="discovery-actions">
              {launch && <a className="button-primary" href={launch.href} target="_blank" rel="noopener noreferrer">{launch.label}<ArrowUpRight size={17} aria-hidden="true" /></a>}
              <Link className="text-link" to={projectHref(selected)}>Explore project <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
        </div>
        <aside className="discovery-shelf" aria-label="Choose your next game">
          <div className="discovery-shelf-heading"><p className="eyebrow">More to play</p><span>{games.length} games to discover</span></div>
          <div className="discovery-game-list">
            {games.map((game, index) => <button key={game.slug} type="button" aria-pressed={selected.slug === game.slug} aria-controls="selected-project" onClick={choose(game.slug)}>
              {game.media && <Picture src={game.media.src} alt="" sizes="100px" width="160" height="90" loading="lazy" />}
              <span><small>0{index + 1} / {game.tags.slice(1, 2).join("") || "Browser game"}</small><strong>{game.title}</strong></span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>)}
          </div>
          <div className="discovery-desktop-controls">{controls}</div>
        </aside>
      </div>
      <a href="#project-collection" className="text-link discovery-browse">Browse all games <ArrowDown size={16} aria-hidden="true" /></a>
    </section>
  );
}
