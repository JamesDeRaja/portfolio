import { openingFacts } from "../data/opening";
import { readWords } from "../utils/ownWords";
import { PANEL_GAP } from "../utils/wallLayout";
import { startPixels, type Pixels, type Scene } from "./pixels";

/**
 * What a first visit shows before anything else has loaded. scripts/prerender.mjs puts this
 * file inside the head of the homepage itself, so it needs no download of its own, and calls
 * it again right after the opening. The same code runs twice: once in the page, and once on a
 * thread of its own, where drawing stays smooth while the page is busy starting up. That
 * thread is started here in the head, so it is ready by the time the page has its styles.
 */
type Order = { canvas: OffscreenCanvas; scene: Scene } | { places: Float32Array };

const SHARPEST = 2;
/** Never keeps the real opening waiting longer than this, in milliseconds. */
const LONGEST_MEETING = 2600;

const toParts = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

function onOwnThread() {
  const thread = self as unknown as { onmessage: (event: MessageEvent<Order>) => void; postMessage: (word: string) => void };
  let pixels: Pixels | null = null;
  thread.onmessage = ({ data }) => {
    if ("canvas" in data) {
      pixels = startPixels(data.canvas, data.scene, () => thread.postMessage("met"));
      if (!pixels) thread.postMessage("failed");
    } else pixels?.meet(data.places);
  };
}

function newThread() {
  const code = document.currentScript?.textContent ?? "";
  const test =
    typeof HTMLCanvasElement.prototype.transferControlToOffscreen === "function" && typeof OffscreenCanvas === "function"
      ? new OffscreenCanvas(1, 1).getContext("webgl")
      : null;
  if (!code || !test) return null;
  test.getExtension("WEBGL_lose_context")?.loseContext();
  try {
    return new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
  } catch {
    return null;
  }
}

function inPage(thread: Worker | null) {
  // Gone before React compares the page with its own copy.
  document.currentScript?.remove();
  const root = document.documentElement;
  const view = document.querySelector<HTMLElement>(".opening-view");
  const panel = view?.querySelector<HTMLElement>(".opening-panel");
  const canvas = view?.querySelector<HTMLCanvasElement>(".opening-pixels");
  let met = () => {};
  const meeting = new Promise<void>((resolve) => {
    met = resolve;
  });
  const giveUp = () => {
    met();
    thread?.terminate();
    delete root.dataset.forming;
    delete window.loadingPixels;
  };
  if (!("forming" in root.dataset) || !view || !panel || !canvas) return giveUp();

  const [name] = openingFacts;
  const scene: Scene = {
    width: view.clientWidth,
    height: view.clientHeight,
    ratio: Math.min(window.devicePixelRatio || 1, SHARPEST),
    bottom: (panel.offsetTop - PANEL_GAP) / view.clientHeight,
    // Somebody's own words need the typeface, so their pixels whirl until the page knows them.
    colors: readWords(window.location.search) ? null : [toParts(name.blocks[0]), toParts(name.blocks[1])],
  };
  const meet = (send: () => void) => {
    send();
    window.setTimeout(met, LONGEST_MEETING);
    return meeting;
  };
  const leave = (stop: () => void) => {
    const away = new IntersectionObserver(([entry]) => {
      // Scrolled past, or opened further down: nobody is watching.
      if (!entry.isIntersecting) end();
    });
    const end = () => {
      away.disconnect();
      stop();
      canvas.hidden = true;
      giveUp();
    };
    away.observe(view);
    return end;
  };

  if (thread) {
    thread.onmessage = ({ data }: MessageEvent<string>) => {
      met();
      if (data === "failed") giveUp();
    };
    const surface = canvas.transferControlToOffscreen();
    thread.postMessage({ canvas: surface, scene } satisfies Order, [surface]);
    window.loadingPixels = {
      meet: (places) => meet(() => thread.postMessage({ places } satisfies Order, [places.buffer])),
      leave: leave(() => {}),
    };
    return;
  }
  const pixels = startPixels(canvas, scene, () => met());
  if (!pixels) return giveUp();
  window.loadingPixels = { meet: (places) => meet(() => pixels.meet(places)), leave: leave(pixels.stop) };
}

if (typeof document === "undefined") onOwnThread();
else if (window.location.pathname === "/" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.dataset.forming = "";
  const thread = newThread();
  window.startLoadingPixels = () => inPage(thread);
}
