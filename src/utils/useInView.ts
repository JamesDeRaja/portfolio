import { useEffect, useRef, useState } from "react";

/** True once the element has scrolled into view, or within `margin` of it. */
export function useInView<T extends Element>(threshold = 0.4, margin = "0px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: margin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, margin]);
  return [ref, inView] as const;
}
