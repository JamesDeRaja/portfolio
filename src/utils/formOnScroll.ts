import { formingZone } from "./formingZone";
import { createPixelField, type Cloud, type Placed } from "./pixelField";
import { photograph } from "./pixelSnapshot";

/** Screens below and above within which elements are read ahead, then forgotten. */
const AHEAD = 1.4;
const FORGET = 3;

interface Piece {
  cloud: Cloud | null;
  /** Raised whenever the element changes, so an outdated reading is thrown away. */
  version: number;
  reading: boolean;
  /** Nothing to read, so do not keep trying. */
  blank: boolean;
  edge: number | null;
}

/**
 * Builds elements out of their own pixels as they rise past the bottom of the screen. How far
 * along each one is depends only on where the page is scrolled to: scrolling back plays it
 * backwards, and stopping stops it.
 */
export function formOnScroll(root: HTMLElement, layer: HTMLElement | null, selector: string) {
  const field = layer && createPixelField(layer);
  const pieces = new Map<HTMLElement, Piece>();
  let frame = 0;
  let queue: HTMLElement[] = [];
  let busy = false;
  let focused: Element | null = null;
  let gone = false;

  const later = () => {
    if (!frame && !gone) frame = requestAnimationFrame(update);
  };
  const forget = (piece: Piece) => {
    piece.version++;
    piece.blank = false;
    if (piece.cloud) field?.free(piece.cloud);
    piece.cloud = null;
  };
  const forgetAll = () => {
    pieces.forEach(forget);
    later();
  };

  /** Reads elements one at a time, with a pause between, so scrolling never waits. */
  const read = async () => {
    if (busy || !field) return;
    busy = true;
    for (let element = queue.shift(); element && !gone; element = queue.shift()) {
      const piece = pieces.get(element);
      if (piece && !piece.cloud) {
        piece.reading = true;
        const { version } = piece;
        const pixels = await photograph(element).catch(() => null);
        piece.reading = false;
        if (!pixels && version === piece.version) piece.blank = true;
        if (!gone && pixels && version === piece.version && !piece.cloud) {
          piece.cloud = field.load(pixels);
          later();
        }
      }
      await new Promise((resolve) => window.setTimeout(resolve, 8));
    }
    busy = false;
  };

  function update() {
    frame = 0;
    const height = window.innerHeight;
    const scrolled = window.scrollY;
    const { front, band, soft } = formingZone();

    // Measure everything first, then change things, so the page is laid out only once.
    const boxes: [HTMLElement, Piece, DOMRect, number][] = [];
    pieces.forEach((piece, element) => {
      if (element.isConnected) {
        const box = element.getBoundingClientRect();
        // A pinned scene goes on forming as if it were still rising.
        const track = "pinned" in element.dataset ? element.parentElement : null;
        boxes.push([element, piece, box, track ? Math.max(0, box.top - track.getBoundingClientRect().top) : 0]);
      }
      else {
        forget(piece);
        pieces.delete(element);
      }
    });
    const visible: Placed[] = [];
    const wanted: HTMLElement[] = [];
    for (const [element, piece, box, ahead] of boxes) {
      // What is on screen before any scrolling is simply there.
      const always = box.top + scrolled < height || band < 1 || (focused !== null && element.contains(focused));
      const edge = always || box.bottom <= front + ahead ? null : Math.max(-soft, Math.round((front + ahead - box.top) * 2) / 2);
      if (edge !== piece.edge) {
        if (edge === null) element.classList.remove("is-forming");
        else {
          if (piece.edge === null) element.classList.add("is-forming");
          element.style.setProperty("--edge", `${edge}px`);
          element.style.setProperty("--soft", `${soft.toFixed(1)}px`);
        }
        piece.edge = edge;
      }
      if (piece.cloud && Math.abs(piece.cloud.pixels.width - box.width) > 2) forget(piece);
      if (piece.cloud && (box.top > height * (1 + FORGET) || box.bottom < -height * FORGET)) forget(piece);
      if (edge !== null && box.top < height && piece.cloud) visible.push({ cloud: piece.cloud, left: box.left, top: box.top, ahead });
      if (!piece.cloud && !piece.reading && !piece.blank && !always && box.top < height * (1 + AHEAD) && box.bottom > -height * 0.5)
        wanted.push(element);
    }
    field?.draw({ front, band: Math.max(1, band), soft: Math.max(1, soft) }, visible);
    queue = wanted;
    if (wanted.length) void read();
  }

  const register = () => {
    root.querySelectorAll<HTMLElement>(selector).forEach((element) => {
      // Leave framer-motion's own animations alone, and never form something inside another.
      if (pieces.has(element) || element.closest("[style*='opacity']") || element.parentElement?.closest("[data-forms]")) return;
      element.dataset.forms = "";
      pieces.set(element, { cloud: null, version: 0, reading: false, blank: false, edge: null });
    });
    later();
  };
  const onLoad = (event: Event) => {
    const { target } = event;
    const piece = target instanceof HTMLElement && target.closest<HTMLElement>("[data-forms]");
    const known = piece && pieces.get(piece);
    if (known) forget(known);
    later();
  };
  const onFocus = () => {
    const active = document.activeElement;
    focused = active && active !== document.body && active !== root && active.matches(":focus-visible") ? active : null;
    later();
  };

  register();
  update();
  const arrivals = new MutationObserver(register);
  arrivals.observe(root, { childList: true, subtree: true });
  const theme = new MutationObserver(forgetAll);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const sizes = new ResizeObserver(later);
  sizes.observe(root);
  void document.fonts?.ready.then(forgetAll);
  root.addEventListener("load", onLoad, true);
  root.addEventListener("focusin", onFocus);
  root.addEventListener("focusout", onFocus);
  window.addEventListener("scroll", later, { passive: true });
  window.addEventListener("resize", later);
  // A jump is photographed at once, so everything must already be as it is there.
  window.addEventListener("jumped", update);
  return () => {
    gone = true;
    cancelAnimationFrame(frame);
    arrivals.disconnect();
    theme.disconnect();
    sizes.disconnect();
    root.removeEventListener("load", onLoad, true);
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("focusout", onFocus);
    window.removeEventListener("scroll", later);
    window.removeEventListener("resize", later);
    window.removeEventListener("jumped", update);
    pieces.forEach((piece, element) => {
      forget(piece);
      element.classList.remove("is-forming");
      delete element.dataset.forms;
    });
    field?.dispose();
  };
}
