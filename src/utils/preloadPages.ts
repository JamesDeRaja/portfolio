import { splitPageAt } from "../routes";

const fetchPage = (pathname: string) => void splitPageAt(pathname)?.load().catch(() => undefined);

/**
 * Has the code of a page ready before it is asked for, so the ripple never waits: the homepage's
 * once everything else is quiet, any other's as soon as somebody points at or touches its link.
 */
export function preloadPages() {
  const onLink = (event: Event) => {
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href^='/']");
    if (link) fetchPage(link.pathname);
  };
  for (const type of ["pointerover", "touchstart", "focusin"]) document.addEventListener(type, onLink, { passive: true });
  const whenQuiet = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 1000));
  const home = () => window.setTimeout(() => whenQuiet(() => fetchPage("/")), 1500);
  if (document.readyState === "complete") home();
  else window.addEventListener("load", home, { once: true });
}
