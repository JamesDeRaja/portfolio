import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { UNSAFE_LocationContext, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { createRipple, rippleShape, type Ripple } from "../utils/pageRipple";
import { readScreen } from "../utils/pixelSnapshot";
import { accentOf } from "../utils/pixelSwap";
import { buzz, sound } from "../utils/feedback";

/** Longest the old page is held while the code for the new one is still loading. */
const LOADING_MS = 1200;
/** Longest it is held for the first pictures of the new page. */
const PICTURES_MS = 70;
/** A tap older than this did not cause the change of page. */
const TAP_MS = 1500;
/** Side of a pixel, in CSS pixels, on phones and on larger screens. */
const CELL = { phone: 4, desk: 5 };

const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const pageReady = async () => {
  const limit = performance.now() + LOADING_MS;
  while (document.querySelector("[data-page-loading]") && performance.now() < limit)
    await pause(16);
  const pictures = [...document.querySelectorAll<HTMLImageElement>("main img")].filter((image) => {
    const box = image.getBoundingClientRect();
    return !image.complete && box.bottom > 0 && box.top < window.innerHeight;
  });
  if (pictures.length)
    await Promise.race([Promise.all(pictures.map((image) => image.decode().catch(() => undefined))), pause(PICTURES_MS)]);
};

const readPage = () =>
  readScreen(document.querySelectorAll("main, footer"), window.innerWidth < 760 ? CELL.phone : CELL.desk);

/** How far along its history the browser is, which tells going forward from going back. */
const placeInHistory = () =>
  window.navigation?.currentEntry?.index ?? (window.history.state as { idx?: number } | null)?.idx ?? 0;

/** How long a section stays lit after a jump to it. Matches section-landed in motion.css. */
const LANDED_MS = 1500;

/** The new page's own colour, which the ripple rings in. The homepage has every area's, so it uses the site's. */
const accentOfPage = () =>
  accentOf((!document.querySelector("main .opening") && document.querySelector("main [class*='accent-']")) || document.documentElement);

/**
 * Holds back a change of page for a moment. A ripple then runs out from wherever was tapped: the
 * old page comes apart into its own pixels as it passes, and they settle as the new page behind it.
 * The browser keeps both pages on screen (View Transitions); the pixels are drawn over them.
 */
export default function PageTransitions({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const [shown, setShown] = useState({ location, navigationType });
  const latest = useRef(location);
  const place = useRef(0);
  const jumping = useRef("");
  const navigate = useNavigate();
  const swiped = useRef(false);
  const canvas = useRef<HTMLCanvasElement>();
  const ripple = useRef<Ripple | null>();
  const tap = useRef({ at: [0, 0] as [number, number], time: -Infinity });
  const turns = useRef(0);

  useEffect(() => {
    const layer = document.createElement("canvas");
    layer.className = "page-pixels";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    canvas.current = layer;
    const onTap = (event: MouseEvent) => {
      // A link followed with the keyboard has no place of its own, so use the link's.
      const box = event.target instanceof Element && !event.detail ? event.target.getBoundingClientRect() : null;
      tap.current = {
        at: box ? [box.left + box.width / 2, box.top + box.height / 2] : [event.clientX, event.clientY],
        time: performance.now(),
      };
    };
    window.addEventListener("click", onTap, true);
    // Built while nothing is going on, so the first change of page does not wait for it.
    const warmUp = window.setTimeout(() => {
      if ("startViewTransition" in document) ripple.current ??= createRipple(layer);
    }, 1200);
    return () => {
      window.removeEventListener("click", onTap, true);
      window.clearTimeout(warmUp);
      layer.remove();
      ripple.current = undefined;
    };
  }, []);

  useLayoutEffect(() => {
    // Phones already animate a swipe back, so a second animation would only get in the way.
    const onPop = (event: PopStateEvent) => {
      swiped.current = "hasUAVisualTransition" in event && event.hasUAVisualTransition === true;
    };
    // The layout puts each page back where it was; a reload is still left to the browser.
    const restore = (mode: ScrollRestoration) => () => {
      window.history.scrollRestoration = mode;
    };
    const [byLayout, byBrowser] = [restore("manual"), restore("auto")];
    byLayout();
    window.addEventListener("popstate", onPop, true);
    window.addEventListener("pagehide", byBrowser);
    window.addEventListener("pageshow", byLayout);
    return () => {
      byBrowser();
      window.removeEventListener("popstate", onPop, true);
      window.removeEventListener("pagehide", byBrowser);
      window.removeEventListener("pageshow", byLayout);
    };
  }, []);

  useEffect(() => {
    place.current = placeInHistory();
    // Links to a part of the same page ripple there too. The homepage scrolls instead, since
    // flying through its scenes is the point of it.
    const onLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("main a[href^='#']");
      if (!link || document.querySelector("main .opening")) return;
      const id = decodeURIComponent(link.hash.slice(1));
      if (!id || !document.getElementById(id)) return;
      event.preventDefault();
      jumping.current = id;
      navigate({ search: window.location.search, hash: link.hash }, { replace: window.location.hash === link.hash });
    };
    document.addEventListener("click", onLink);
    return () => document.removeEventListener("click", onLink);
  }, [navigate]);

  useLayoutEffect(() => {
    const leaving = latest.current;
    if (leaving === location) return;
    latest.current = location;
    const show = () => setShown({ location, navigationType });
    const forward = placeInHistory() > place.current;
    place.current = placeInHistory();
    const jump = jumping.current;
    jumping.current = "";
    const plain =
      swiped.current ||
      (leaving.pathname === location.pathname && !jump) ||
      !document.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    swiped.current = false;
    if (plain) {
      show();
      return;
    }
    const page = document.documentElement;
    const layer = canvas.current;
    if (layer && ripple.current === undefined) ripple.current = createRipple(layer);
    const pixels = ripple.current;
    const tapped = performance.now() - tap.current.time < TAP_MS;
    // The browser's own buttons come in from their side: back from the left, forward from the right.
    const from: [number, number] = tapped ? tap.current.at : [navigationType === "POP" && !forward ? 0 : window.innerWidth, window.innerHeight / 2];
    tap.current.time = -Infinity;
    const shape = rippleShape(from);
    const id = ++turns.current;
    const before = pixels && readPage();
    let waves: Animation[] = [];
    const turn = document.startViewTransition(async () => {
      page.dataset.rippling = "";
      flushSync(show);
      window.dispatchEvent(new Event("jumped"));
      await pageReady();
      if (id !== turns.current) return;
      const top = document.querySelector(".header-inner")?.getBoundingClientRect().bottom ?? 0;
      pixels?.start({ from, accent: accentOfPage(), top }, before ?? null, readPage());
      page.style.setProperty("--ripple-x", `${from[0]}px`);
      page.style.setProperty("--ripple-y", `${from[1]}px`);
      page.style.setProperty("--ripple-band", `${shape.band}px`);
      page.style.setProperty("--ripple-soft", `${shape.soft}px`);
    });
    turn.ready
      .then(() => {
        const { duration, easing } = shape;
        const landed = jump && document.getElementById(jump);
        if (landed) {
          landed.dataset.landed = "";
          window.setTimeout(() => delete landed.dataset.landed, LANDED_MS);
        }
        buzz(12);
        sound()?.burst(0.35);
        waves = ["old", "new"].map((side) =>
          page.animate(
            { "--ripple": ["0px", `${shape.end}px`] },
            { duration, easing, fill: "both", pseudoElement: `::view-transition-${side}(root)` },
          ),
        );
        const follow = () => {
          if (id !== turns.current || !("rippling" in page.dataset)) return;
          pixels?.draw(waves[0].effect?.getComputedTiming().progress ?? 1, Number(waves[0].currentTime ?? duration) / 1000);
          requestAnimationFrame(follow);
        };
        follow();
      })
      // Rejected when a second change overtakes this one, which is fine.
      .catch(() => undefined);
    turn.finished
      .catch(() => undefined)
      .then(() => {
        waves.forEach((wave) => wave.cancel());
        if (id !== turns.current) return;
        delete page.dataset.rippling;
        pixels?.stop();
      });
  }, [location, navigationType]);

  return <UNSAFE_LocationContext.Provider value={shown}>{children}</UNSAFE_LocationContext.Provider>;
}
