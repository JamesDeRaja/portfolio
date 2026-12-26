import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from "react";

interface Look {
  opacity?: number;
  /** Pixels below its place. */
  y?: number;
  width?: number | string;
}

interface RevealProps extends HTMLAttributes<HTMLElement> {
  as?: "div" | "section";
  initial: Look;
  /** What it becomes as soon as the page is shown. */
  animate?: Look;
  /** What it becomes once it has been scrolled to. */
  whileInView?: Look;
  viewport?: { once: boolean; margin?: string };
  /** In seconds. */
  transition?: { duration?: number; delay?: number; ease?: [number, number, number, number] };
}

const styleOf = ({ y, ...look }: Look, settled: boolean): CSSProperties => ({
  ...look,
  ...(y !== undefined && { transform: settled && !y ? "none" : `translateY(${y}px)` }),
});

/** Fades or grows into place once, when the page opens or when it is scrolled to. */
export default function Reveal({ as: Tag = "div", initial, animate, whileInView, viewport, transition, ...rest }: RevealProps) {
  const element = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const waits = !animate;
  const margin = viewport?.margin;
  useEffect(() => {
    if (!element.current) return;
    if (!waits) {
      // One painted frame at the start, or there would be nothing to move from.
      const frame = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(frame);
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        setShown(true);
      },
      { rootMargin: margin },
    );
    watcher.observe(element.current);
    return () => watcher.disconnect();
  }, [waits, margin]);
  const { duration = 0.4, delay = 0, ease = [0.42, 0, 0.58, 1] } = transition ?? {};
  const look = shown ? (animate ?? whileInView ?? initial) : initial;
  return (
    <Tag
      {...rest}
      ref={element}
      style={{
        ...styleOf(look, shown),
        ...(shown && { transition: ["opacity", "transform", "width"].map((part) => `${part} ${duration}s cubic-bezier(${ease.join()}) ${delay}s`).join() }),
      }}
    />
  );
}
