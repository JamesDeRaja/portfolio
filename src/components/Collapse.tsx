import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { collapse } from "../data/collapse";
import { hiringProfile } from "../data/hiring";
import { portfolioProjects } from "../data/portfolio";
import { BANG, EAT_FOR, EAT_FROM, WHOLE } from "../utils/collapseShaders";
import { createCollapseStage, type CollapseScene, type CollapseStage } from "../utils/collapseStage";
import { breathe } from "../utils/breathe";
import { buzz, sound } from "../utils/feedback";
import { typeface } from "../utils/fonts";
import { setDrawing } from "../utils/pixelSnapshot";
import { pictureAtLeast } from "../utils/pictureSizes";

const PAPER: [number, number, number] = [23 / 255, 16 / 255, 31 / 255];
const INK = "#f6f0fa";
const GOLD = "#ffb938";
const SHARPEST = 2;
const SLOW_FRAME_MS = 21;
const MAX_FRAME_MS = 80;
const FONT_WAIT_MS = 2500;
const TILE_PIXELS = 720;

const pictures = collapse.wall.flatMap((slug) => {
  const src = portfolioProjects.find((project) => project.slug === slug)?.media?.src;
  return src ? [pictureAtLeast(src, TILE_PIXELS)] : [];
});

/** Loads a picture at about the size it is shown, decoded away from the main thread. */
async function fetchPicture(src: string): Promise<ImageBitmap | null> {
  try {
    const file = await (await fetch(src)).blob();
    const full = await createImageBitmap(file);
    if (full.width <= TILE_PIXELS) return full;
    const small = await createImageBitmap(full, {
      resizeWidth: TILE_PIXELS,
      resizeHeight: Math.round((full.height / full.width) * TILE_PIXELS),
      resizeQuality: "high",
    });
    full.close();
    return small;
  } catch {
    return null;
  }
}

/** Paints every project edge to edge, with the warning across the middle. */
function paintWall(images: ImageBitmap[], width: number, height: number, ratio: number) {
  const wall = document.createElement("canvas");
  wall.width = Math.round(width * ratio);
  wall.height = Math.round(height * ratio);
  const stop = { x: width / 2, y: height / 2, radius: 5 };
  const context = wall.getContext("2d");
  if (!context) return { wall, stop };
  context.scale(ratio, ratio);
  context.fillStyle = "#0d0813";
  context.fillRect(0, 0, width, height);

  const columns = width < 760 ? 3 : 5;
  const rows = Math.max(3, Math.round(height / (width / columns / 1.25)));
  const [wide, tall] = [width / columns, height / rows];
  if (images.length)
    for (let i = 0; i < columns * rows; i++) {
      const [column, row] = [i % columns, Math.floor(i / columns)];
      const image = images[(i + row) % images.length];
      const scale = Math.max(wide / image.width, tall / image.height);
      const [across, down] = [wide / scale, tall / scale];
      context.drawImage(
        image, (image.width - across) / 2, (image.height - down) / 2, across, down,
        column * wide + 1.5, row * tall + 1.5, wide - 3, tall - 3,
      );
    }

  // Each line sits on its own strip, so it reads over anything.
  const lines = collapse.warning;
  const font = (size: number) => `850 ${size}px Archivo, "Arial Black", Arial, sans-serif`;
  if ("fontStretch" in context) context.fontStretch = "expanded";
  context.font = font(100);
  const widest = Math.max(...lines.map((line) => context.measureText(line).width));
  const size = Math.min(118, ((width * 0.88) / (widest + 60)) * 100, height * 0.16);
  context.font = font(size);
  const pad = size * 0.24;
  const step = size * 1.16;
  const left = (width - (widest * size) / 100) / 2;
  const top = height * 0.47 - (step * lines.length) / 2;
  lines.forEach((line, i) => {
    const last = i === lines.length - 1;
    const words = last ? line.replace(/\.$/, "") : line;
    const baseline = top + step * i + size * 0.9;
    const length = context.measureText(words).width;
    context.fillStyle = "#17101f";
    context.fillRect(left - pad, top + step * i, length + pad * 2 + (last ? size * 0.3 : 0), step + 1);
    context.fillStyle = last ? GOLD : INK;
    context.fillText(words, left, baseline);
    if (!last) return;
    stop.radius = Math.max(4, size * 0.1);
    stop.x = left + length + stop.radius * 1.9;
    stop.y = baseline - stop.radius;
    context.beginPath();
    context.arc(stop.x, stop.y, stop.radius, 0, Math.PI * 2);
    context.fill();
  });
  return { wall, stop };
}

/**
 * Every project on one wall, with a warning whose full stop is a black hole. Scrolling feeds
 * it: the wall spirals in pixel by pixel, goes off, and the same pixels come back as James.
 */
export default function Collapse() {
  const [live, setLive] = useState(false);
  const runway = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const face = useRef<HTMLImageElement>(null);

  // Before the first paint, so links further down the page still land where they should.
  useLayoutEffect(() => {
    setLive("WebGL2RenderingContext" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const [track, host, surface, portrait] = [runway.current, view.current, canvas.current, face.current];
    if (!live || !track || !host || !surface || !portrait) return;
    let stage: CollapseStage | null = null;
    let images: ImageBitmap[] = [];
    let gone = false;
    let ready = false;
    let onScreen = false;
    let frame = 0;
    let previous = 0;
    let at = -1;
    let slow = 0;
    let frames = 0;
    let ratio = Math.min(window.devicePixelRatio || 1, SHARPEST);

    const goal = () => {
      const box = track.getBoundingClientRect();
      const travel = box.height - host.clientHeight;
      return Math.min(1, Math.max(0, (host.getBoundingClientRect().top - box.top) / travel));
    };
    /** The real portrait takes over from its pixels, then the words rise in. */
    const reveal = () => {
      const part = (from: number, to: number) => Math.min(1, Math.max(0, (at - from) / (to - from)));
      host.style.setProperty("--face", part(WHOLE, WHOLE + 0.025).toFixed(3));
      host.style.setProperty("--words", part(WHOLE + 0.01, WHOLE + 0.055).toFixed(3));
      host.classList.toggle("is-whole", at > WHOLE + 0.01);
    };
    const compose = (): CollapseScene => {
      const [width, height] = [host.clientWidth, host.clientHeight];
      const outer = host.getBoundingClientRect();
      const box = portrait.getBoundingClientRect();
      return {
        ...paintWall(images, width, height, ratio),
        face: portrait,
        frame: { x: box.left - outer.left, y: box.top - outer.top, width: box.width, height: box.height },
      };
    };
    const raise = (scene: CollapseScene) => {
      stage?.resize(host.clientWidth, host.clientHeight, ratio, scene);
      stage?.draw(Math.max(0, at));
    };
    const fit = () => {
      if (!stage || !ready) return;
      const scene = compose();
      setDrawing(host, scene.wall);
      raise(scene);
    };
    const tick = (now: number) => {
      const elapsed = previous ? Math.min(now - previous, MAX_FRAME_MS) : 0;
      previous = now;
      frame = requestAnimationFrame(tick);
      const target = goal();
      const before = at;
      at = at < 0 || Math.abs(target - at) < 0.0004 ? target : at + (target - at) * (1 - Math.exp(-elapsed / 80));
      if (at === before) {
        // Nothing moves unless the page does.
        sound()?.rumble(0);
        slow = frames = 0;
        return;
      }
      reveal();
      const eaten = (at - EAT_FROM) / EAT_FOR;
      sound()?.rumble(eaten > 0 && at < BANG - 0.05 ? Math.min(1, 0.25 + eaten * 0.75) : 0);
      stage?.draw(at);
      if (elapsed && elapsed < MAX_FRAME_MS) {
        slow += elapsed;
        frames++;
      }
      if (frames === 45) {
        if (slow / frames > SLOW_FRAME_MS && ratio > 1) {
          ratio = Math.max(1, ratio - 0.35);
          stage?.resize(host.clientWidth, host.clientHeight, ratio);
          stage?.draw(at);
        }
        slow = 0;
        frames = 0;
      }
    };
    const redraw = () => stage?.draw(Math.max(0, at));
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (ready && stage && onScreen && !document.hidden) frame = requestAnimationFrame(tick);
      else sound()?.rumble(0);
    };
    const open = async () => {
      const [found] = await Promise.all([
        Promise.all(pictures.map(fetchPicture)),
        typeface('850 100px "Archivo"', FONT_WAIT_MS),
        portrait.decode().catch(() => undefined),
      ]);
      if (gone) return;
      await breathe();
      images = found.filter((image): image is ImageBitmap => image !== null);
      stage = createCollapseStage(surface, PAPER, {
        onBang() {
          sound()?.burst(1.5);
          buzz(60);
        },
        onWhole() {
          sound()?.land(4, true);
          buzz(24);
        },
      });
      if (!stage) {
        setLive(false);
        return;
      }
      await breathe();
      if (gone) return;
      // The same as fit(), a step at a time.
      const [width, height] = [host.clientWidth, host.clientHeight];
      const scene = compose();
      await breathe();
      if (gone) return;
      setDrawing(host, scene.wall);
      await breathe();
      if (gone) return;
      raise(scene);
      ready = true;
      await breathe();
      if (gone) return;
      if (width !== host.clientWidth || height !== host.clientHeight) fit();
      sync();
    };
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        portrait.loading = "eager";
        void open();
      },
      { rootMargin: "200% 0px" },
    );
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    const resizes = new ResizeObserver(fit);
    const lost = (event: Event) => {
      event.preventDefault();
      stage = null;
      setLive(false);
    };
    near.observe(track);
    visibility.observe(track);
    resizes.observe(host);
    surface.addEventListener("webglcontextlost", lost);
    surface.addEventListener("redraw", redraw);
    document.addEventListener("visibilitychange", sync);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      sound()?.rumble(0);
      near.disconnect();
      visibility.disconnect();
      resizes.disconnect();
      surface.removeEventListener("webglcontextlost", lost);
      surface.removeEventListener("redraw", redraw);
      document.removeEventListener("visibilitychange", sync);
      stage?.dispose();
      images.forEach((image) => image.close());
    };
  }, [live]);

  return (
    <section ref={runway} className="black-hole" hidden={!live} aria-labelledby="black-hole-title">
      <div ref={view} className="black-hole-view" data-pinned="">
        <canvas ref={canvas} className="black-hole-stage" aria-hidden="true" />
        <div className="portfolio-container black-hole-end">
          <img
            ref={face}
            className="black-hole-face"
            src="/images/james.jpg"
            alt="James De Raja"
            width="800"
            height="800"
            loading="lazy"
          />
          <div className="black-hole-words">
            <h2 id="black-hole-title">{collapse.title}</h2>
            <p>{collapse.body}</p>
            <div className="black-hole-actions">
              <a className="button-primary" href={hiringProfile.contactHref}>
                Email James
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
