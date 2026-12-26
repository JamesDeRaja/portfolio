import { useEffect, useRef, useState, type RefObject } from "react";
import { createBlockStage, type BlockStage, type StageWords } from "./blockStage";
import { isName, rasterizeWords } from "./blockWords";
import { breathe } from "./breathe";
import { buzz, sound } from "./feedback";
import { typeface } from "./fonts";
import { layWall, PANEL_GAP, STAGE_PAPER } from "./wallLayout";

/** A press this long gathers the blocks instead of smashing them. */
const PRESS_MS = 190;
const FONT_WAIT_MS = 900;
const SHARPEST = 2;
const SOFTEST = 1;
/** Average frame time above which the picture is made a little softer. */
const SLOW_FRAME_MS = 21;
const MAX_FRAME_MS = 80;

interface SceneOptions {
  host: RefObject<HTMLElement>;
  surface: RefObject<HTMLCanvasElement>;
  /** Text laid over the bottom of the scene; the words stay above it. */
  panel: RefObject<HTMLElement>;
  words: StageWords;
  /** How far through the wall the page has scrolled, from 0 to 1. */
  dive: (host: HTMLElement) => number;
  onSmash: (at: [number, number], power: number) => void;
  /** How long to wait for the typeface, in milliseconds, when something else is on screen meanwhile. */
  patience?: number;
  /** Brings in whatever was shown while loading, to meet the finished words. Not run when scrolled past. */
  meet?: (stage: BlockStage) => Promise<void> | undefined;
  /** Runs instead of all this when the device can't draw the scene. */
  onFail?: () => void;
  /** Runs once the scene is on screen, unless it starts out scrolled past. */
  onStart?: (stage: BlockStage) => void;
  onFrame?: () => void;
}

/** Runs a wall of blocks: sizing, frames, touch, and flying through it as the page scrolls. */
export function useBlockScene(options: SceneOptions) {
  const latest = useRef(options);
  latest.current = options;
  const stage = useRef<BlockStage | null>(null);
  const still = useRef(false);
  const [live, setLive] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    const { host: hostRef, surface: surfaceRef, panel: panelRef } = latest.current;
    const host = hostRef.current;
    const surface = surfaceRef.current;
    const panel = panelRef.current;
    if (!host || !surface || !panel) return;

    let dispose: (() => void) | undefined;
    const create = () => {
      const wall = createBlockStage(surface, latest.current.words, STAGE_PAPER, {
        onBurst(power) {
          sound()?.burst(power);
          buzz(30);
        },
        onLand(letter, last) {
          sound()?.land(letter, last);
          buzz(last ? 22 : 8);
        },
        onCrack() {
          sound()?.burst(0.7);
          buzz(24);
        },
        onClose() {
          sound()?.land(4, true);
          buzz(24);
        },
      });
      if (!wall) latest.current.onFail?.();
      return wall;
    };
    const run = (wall: BlockStage) => {
      stage.current = wall;

      const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      let ratio = Math.min(window.devicePixelRatio || 1, SHARPEST);
      let frame = 0;
      let previous = 0;
      let onScreen = true;
      let slow = 0;
      let frames = 0;
      let dive = 0;
      let started = false;
      let disposed = false;

      const fit = () => {
        wall.resize((panel.offsetTop - PANEL_GAP) / host.clientHeight, ratio);
        wall.draw(0);
      };
      const report = () => setLive(onScreen && !document.hidden && dive < 0.05);
      const setDive = (amount: number) => {
        dive = amount;
        report();
        wall.dive(amount);
        host.style.setProperty("--dive", amount.toFixed(3));
        host.toggleAttribute("data-open", amount > 0.2);
      };
      const target = () => (motion.matches ? 0 : Math.min(1, Math.max(0, latest.current.dive(host))));
      const tick = (time: number) => {
        const elapsed = previous ? Math.min(time - previous, MAX_FRAME_MS) : 0;
        previous = time;
        frame = requestAnimationFrame(tick);
        const goal = target();
        // Follows the finger with a little weight behind it.
        const next = Math.abs(goal - dive) < 0.001 ? goal : dive + (goal - dive) * (1 - Math.exp(-elapsed / 75));
        if (next === 1 && dive === 1) return;
        if (next !== dive) setDive(next);
        wall.draw(elapsed / 1000);
        latest.current.onFrame?.();
        // A long gap is the browser pausing the page, not a slow phone.
        if (elapsed < MAX_FRAME_MS) {
          slow += elapsed;
          frames++;
        }
        if (frames === 45) {
          if (slow / frames > SLOW_FRAME_MS && ratio > SOFTEST) {
            ratio = Math.max(SOFTEST, ratio - 0.35);
            fit();
          }
          slow = 0;
          frames = 0;
        }
      };
      const sync = () => {
        if (!started) return;
        cancelAnimationFrame(frame);
        previous = 0;
        slow = 0;
        frames = 0;
        still.current = motion.matches;
        if (motion.matches) {
          setDive(0);
          wall.settle();
          wall.draw(0);
        } else if (onScreen && !document.hidden) frame = requestAnimationFrame(tick);
        report();
      };

      const toClip = (event: MouseEvent): [number, number] => {
        const box = surface.getBoundingClientRect();
        return [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2];
      };
      const isControl = (event: Event) => Boolean((event.target as Element).closest("a, button, form"));
      // One press is a tap, a hold or a drag, decided by how long and how far it goes.
      let press = 0;
      let held = 0;
      let swallow = false;
      let start = [0, 0];
      const onDown = (event: PointerEvent) => {
        swallow = false;
        if (!event.isPrimary || event.button || motion.matches || dive > 0.05 || isControl(event)) return;
        const at = toClip(event);
        start = [event.clientX, event.clientY];
        press = window.setTimeout(() => {
          press = 0;
          held = performance.now();
          wall.hold(at);
          sound()?.charge(true);
          setHolding(true);
        }, PRESS_MS);
      };
      const onMove = (event: PointerEvent) => {
        const at = toClip(event);
        if (held) wall.hold(at);
        else {
          if (event.buttons && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 10) {
            window.clearTimeout(press);
            press = 0;
            swallow = true;
          }
          wall.point(at);
        }
      };
      const release = () => {
        window.clearTimeout(press);
        press = 0;
        if (!held) return 0;
        const charge = Math.min(1, (performance.now() - held) / 1000);
        held = 0;
        swallow = true;
        sound()?.charge(false);
        setHolding(false);
        return 1.05 + charge * 0.6;
      };
      const onUp = (event: PointerEvent) => {
        const power = release();
        if (power) latest.current.onSmash(toClip(event), power);
        if (event.pointerType !== "mouse") wall.point(null);
      };
      const onCancel = () => {
        if (release()) wall.letGo();
        wall.point(null);
      };
      const onTouchMove = (event: TouchEvent) => {
        if (held && event.cancelable) event.preventDefault();
      };
      const onMenu = (event: Event) => {
        if (held) event.preventDefault();
      };
      const onClick = (event: MouseEvent) => {
        if (swallow || dive > 0.05 || isControl(event)) return;
        latest.current.onSmash(toClip(event), 1);
      };
      const redraw = () => wall.draw(0);
      const stop = (event: Event) => {
        event.preventDefault();
        cancelAnimationFrame(frame);
        setDrawn(false);
      };

      fit();
      // The blocks copy the page's typeface, so give it a moment to arrive.
      const begin = () => {
        if (started || disposed) return;
        started = true;
        setDive(target());
        wall.settle();
        setDrawn(true);
        if (!motion.matches && dive < 0.05) latest.current.onStart?.(wall);
        sync();
      };
      const { words, patience: longest = FONT_WAIT_MS } = latest.current;
      const patience = isName(words.lines) ? 0 : longest;
      void typeface('900 100px "Archivo"', patience)
        .then(() => {
          if (disposed) return;
          // Text below the words may have changed height with the typeface.
          fit();
          wall.settle();
          if (!motion.matches && target() < 0.05) return latest.current.meet?.(wall);
        })
        .then(begin);

      const resizes = new ResizeObserver(fit);
      const visibility = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      });
      resizes.observe(host);
      visibility.observe(host);
      motion.addEventListener("change", sync);
      document.addEventListener("visibilitychange", sync);
      surface.addEventListener("webglcontextlost", stop);
      surface.addEventListener("redraw", redraw);
      host.addEventListener("pointermove", onMove, { passive: true });
      host.addEventListener("pointerdown", onDown);
      host.addEventListener("pointerup", onUp);
      host.addEventListener("pointercancel", onCancel);
      host.addEventListener("pointerleave", onCancel);
      host.addEventListener("touchmove", onTouchMove, { passive: false });
      host.addEventListener("contextmenu", onMenu);
      host.addEventListener("click", onClick);
      dispose = () => {
        disposed = true;
        window.clearTimeout(press);
        cancelAnimationFrame(frame);
        stage.current = null;
        resizes.disconnect();
        visibility.disconnect();
        motion.removeEventListener("change", sync);
        document.removeEventListener("visibilitychange", sync);
        surface.removeEventListener("webglcontextlost", stop);
        surface.removeEventListener("redraw", redraw);
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerdown", onDown);
        host.removeEventListener("pointerup", onUp);
        host.removeEventListener("pointercancel", onCancel);
        host.removeEventListener("pointerleave", onCancel);
        host.removeEventListener("touchmove", onTouchMove);
        host.removeEventListener("contextmenu", onMenu);
        host.removeEventListener("click", onClick);
        wall.dispose();
      };
    };

    let gone = false;
    const build = async () => {
      // Something is waiting to hand over to the opening, so it starts at once. Others have time.
      const early = Boolean(latest.current.meet);
      if (!early) await typeface('900 100px "Archivo"', FONT_WAIT_MS).then(breathe);
      const wall = gone ? null : create();
      if (!wall) return;
      if (!early) {
        await breathe();
        // Found now and remembered, so putting the blocks in place later is quick.
        const bottom = (panel.offsetTop - PANEL_GAP) / host.clientHeight;
        rasterizeWords(latest.current.words.lines, layWall(surface.clientWidth / surface.clientHeight, bottom).area);
        await breathe();
      }
      if (gone) wall.dispose();
      else run(wall);
    };
    // Scenes further down the page wait until they are nearly in view.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void build();
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(host);
    return () => {
      gone = true;
      near.disconnect();
      dispose?.();
    };
  }, []);

  return { stage, still, live, drawn, holding };
}
