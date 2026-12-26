import { createRipple, rippleShape, type Hit, type Ripple } from "./pageRipple";
import { readScreen, type Shot } from "./pixelSnapshot";

/** Side of a pixel, in CSS pixels, on phones and on larger screens. */
const CELL = { phone: 4, desk: 5 };
/** A part of the page changes a little faster than a whole one, and leaves faster still. */
const PACE = 0.8;
const LEAVING = { pace: 0.62, easing: "cubic-bezier(.3,.3,.7,.8)" };

interface Layer {
  canvas: HTMLCanvasElement;
  ripple: Ripple | null;
  /** Ends the change that is under way. */
  finish?: () => void;
  /** How far that change has got, from 0 to 1. */
  reached?: () => number;
}

const layers = new WeakMap<HTMLElement, Layer>();
/** Left behind by things that went away, so the next one to appear need not build its own. */
const spare: Layer[] = [];

const layerOf = (host: HTMLElement) => {
  const known = layers.get(host) ?? spare.pop();
  if (known) {
    layers.set(host, known);
    return known;
  }
  const canvas = document.createElement("canvas");
  canvas.className = "swap-pixels";
  canvas.setAttribute("aria-hidden", "true");
  const layer: Layer = { canvas, ripple: createRipple(canvas) };
  layers.set(host, layer);
  return layer;
};

/** Makes room for more rows, so that two contents of different heights can be matched up. */
const stretch = (shot: Shot, rows: number): Shot => {
  const data = new Uint8ClampedArray(shot.columns * rows * 4);
  data.set(shot.data.subarray(0, data.length));
  return { ...shot, rows, data };
};

const partsOf = (color: string): Hit["accent"] => {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!context) return [1, 0.72, 0.22];
  context.fillStyle = color.trim() || "#ffb938";
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return [red / 255, green / 255, blue / 255];
};

/** The colour a part of the page rings in. */
export const accentOf = (element: Element) => {
  const style = getComputedStyle(element);
  return partsOf(style.getPropertyValue("--area-accent") || style.getPropertyValue("--accent"));
};

/** Puts the canvas over a part of the page and tells the style sheet where the ripple is. */
const cover = (frame: HTMLElement, canvas: HTMLCanvasElement, at: Hit["from"], view: { width: number; height: number }) => {
  const shape = rippleShape(at, view);
  canvas.style.height = `${view.height}px`;
  frame.append(canvas);
  Object.entries({ "--ripple-x": at[0], "--ripple-y": at[1], "--ripple-band": shape.band, "--ripple-soft": shape.soft }).forEach(
    ([name, value]) => frame.style.setProperty(name, `${value}px`),
  );
  return shape;
};

/** The point of a part of the page nearest to somewhere on the screen. */
const nearest = ([x, y]: Hit["from"], box: DOMRect, height = box.height): Hit["from"] => [
  Math.min(box.width, Math.max(0, x - box.left)),
  Math.min(height, Math.max(0, y - box.top)),
];

const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface SwapOptions {
  /** Where on the screen it was set off; the ripple starts at the nearest edge. */
  from: [number, number];
  /** False when it happens by itself. */
  tapped?: boolean;
  /** Nothing was there before: it only comes together. */
  arriving?: boolean;
}

/**
 * Changes what an element shows by breaking it into its own pixels, which settle as whatever
 * `change` puts there. `change` must be done when it returns. The element needs a parent of its
 * own size with `position: relative`; the styles are under "Changing part of a page" in motion.css.
 */
export function swapInPixels(host: HTMLElement, change: () => void, { from, tapped = true, arriving = false }: SwapOptions) {
  layers.get(host)?.finish?.();
  const old = host.getBoundingClientRect();
  const unseen = !arriving && (old.bottom < 0 || old.top > window.innerHeight);
  const { parentElement: frame } = host;
  if (!frame || unseen || isCalm()) return change();
  const layer = layerOf(host);
  const { canvas, ripple } = layer;
  if (!ripple) return change();

  const cell = window.innerWidth < 760 ? CELL.phone : CELL.desk;
  const before = arriving ? null : readScreen([host], cell, old);
  const ghost = arriving ? null : (host.cloneNode(true) as HTMLElement);
  change();
  const box = host.getBoundingClientRect();
  const view = { width: box.width, height: Math.max(arriving ? 0 : old.height, box.height) };
  const after = readScreen([host], cell, new DOMRect(box.left, box.top, view.width, view.height));
  if (!after || (!arriving && before?.columns !== after.columns)) return;

  const at = nearest(from, box, view.height);
  if (ghost) {
    ghost.removeAttribute("id");
    ghost.removeAttribute("aria-live");
    ghost.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
    ghost.inert = true;
    ghost.setAttribute("aria-hidden", "true");
    ghost.classList.add("swap-ghost");
    ghost.style.height = `${old.height}px`;
    frame.append(ghost);
  }
  const { end, duration, easing } = cover(frame, canvas, at, view);
  const blank = { ...after, data: new Uint8ClampedArray(after.data.length) };
  ripple.start({ from: at, accent: accentOf(host), top: 0, view, sparks: tapped }, before ? stretch(before, after.rows) : blank, after);
  host.classList.add("is-swapping");
  const timing: KeyframeAnimationOptions = { duration: duration * PACE, easing, fill: "both" };
  const waves = [host, ghost].flatMap((side) => (side ? [side.animate({ "--ripple": ["0px", `${end}px`] }, timing)] : []));

  const finish = () => {
    if (layer.finish !== finish) return;
    layer.finish = layer.reached = undefined;
    waves.forEach((wave) => wave.cancel());
    host.classList.remove("is-swapping");
    ghost?.remove();
    canvas.remove();
    ripple.stop();
  };
  layer.finish = finish;
  layer.reached = () => waves[0].effect?.getComputedTiming().progress ?? 1;
  const follow = () => {
    if (layer.finish !== finish) return;
    if (!host.isConnected || waves[0].playState === "finished") return finish();
    ripple.draw(waves[0].effect?.getComputedTiming().progress ?? 1, Number(waves[0].currentTime ?? 0) / 1000);
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
}

/**
 * Plays something's arrival backwards, for when it is about to be taken off the page: it comes
 * apart from the far side and its pixels run back to where they came from. A copy does the
 * leaving, so the real one can go at once and nobody has to wait for it.
 */
export function leaveInPixels(host: HTMLElement, from: [number, number]) {
  const frame = host.parentElement;
  const place = frame?.parentElement;
  // Closed before it was all there: it turns round where it is.
  const start = layers.get(host)?.reached?.() ?? 1;
  layers.get(host)?.finish?.();
  if (!frame || !place || isCalm()) return;
  const layer = layerOf(host);
  const { canvas, ripple } = layer;
  const box = host.getBoundingClientRect();
  const pixels = ripple && readScreen([host], window.innerWidth < 760 ? CELL.phone : CELL.desk, box);
  if (!pixels) return;

  const ghost = frame.cloneNode(true) as HTMLElement;
  [ghost, ...ghost.querySelectorAll("[id]")].forEach((element) => element.removeAttribute("id"));
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  ghost.style.pointerEvents = "none";
  const copy = ghost.children[0];
  copy.classList.add("is-swapping");
  const at = nearest(from, box);
  const view = { width: box.width, height: box.height };
  const { end, duration } = cover(ghost, canvas, at, view);
  const blank = { ...pixels, data: new Uint8ClampedArray(pixels.data.length) };
  ripple.start({ from: at, accent: accentOf(host), top: 0, view, sparks: false }, blank, pixels);
  ripple.draw(start, 0);
  place.append(ghost);
  const wave = copy.animate(
    { "--ripple": [`${end * start}px`, "0px"] },
    { duration: duration * LEAVING.pace * start, easing: LEAVING.easing, fill: "both" },
  );
  layers.delete(host);
  const follow = () => {
    if (wave.playState === "finished" || !ghost.isConnected) {
      ghost.remove();
      canvas.remove();
      ripple.stop();
      spare.push(layer);
      return;
    }
    ripple.draw(start * (1 - (wave.effect?.getComputedTiming().progress ?? 1)), 0);
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
}
