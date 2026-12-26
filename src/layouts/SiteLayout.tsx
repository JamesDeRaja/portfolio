import { useEffect, useLayoutEffect, useRef } from "react";
import { Link, Outlet, useLocation, useNavigationType } from "react-router-dom";
import { MeasurementContext, UpNext } from "../components/Portfolio";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { ScrollProgress, usePixelForming, useSpotlight } from "../components/Motion";
import { categories, portfolioProjects } from "../data/portfolio";

export default function SiteLayout() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const main = useRef<HTMLElement>(null);
  const pixels = useRef<HTMLDivElement>(null);
  usePixelForming(location.pathname, pixels);
  useSpotlight();
  const isLegacy =
    location.pathname.startsWith("/lab/") ||
    location.pathname.startsWith("/case-studies/") ||
    location.pathname === "/raw-data";
  const project = portfolioProjects.find(
    (item) =>
      item.detailPath === location.pathname ||
      item.legacyPaths?.includes(location.pathname),
  );
  const category = categories.find(
    (item) => item.slug === (project?.categories[0] ?? "game-labs"),
  );
  // Read as it happens: by the time a page is taken down, the browser has already moved.
  const scrolled = useRef(0);
  const placed = useRef<string>();
  useEffect(() => {
    const onScroll = () => {
      scrolled.current = window.scrollY;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useLayoutEffect(() => {
    const { key, pathname } = location;
    // Links within a page glide, unless a ripple is already taking them there; a new page is simply there.
    const behavior = placed.current === pathname && !("rippling" in document.documentElement.dataset) ? "auto" : "instant";
    const place = (): HTMLElement | null => {
      const aliases: Record<string, string> = {
        writing: "explore",
        "tech-focus": "explore",
        skills: "experience",
        evidence: "case-studies",
        work: "case-studies",
      };
      const hash = decodeURIComponent(location.hash.slice(1));
      const target = hash
        ? (document.getElementById(hash) ?? document.getElementById(aliases[hash] ?? hash))
        : null;
      if (target) target.scrollIntoView({ behavior });
      else
        window.scrollTo({
          top: navigationType === "POP" ? (positions.current.get(key) ?? 0) : 0,
          behavior: "instant",
        });
      return target;
    };
    // At once, so the new page is never seen in the wrong place, then again when it is laid out.
    place();
    const frame = requestAnimationFrame(() => {
      const target = place();
      if (navigationType === "POP") return;
      // The keyboard carries on from wherever the link led.
      if (target && !target.hasAttribute("tabindex")) target.tabIndex = -1;
      (target ?? main.current)?.focus({ preventScroll: true });
    });
    placed.current = pathname;
    const savedPositions = positions.current;
    return () => {
      savedPositions.set(key, scrolled.current);
      cancelAnimationFrame(frame);
    };
  }, [location, navigationType]);
  return (
    <div className="site-shell">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <ScrollProgress />
      <Navbar />
      <main id="main" ref={main} tabIndex={-1}>
        {isLegacy && (
          <nav
            className="portfolio-container breadcrumbs legacy-breadcrumbs"
            aria-label="Breadcrumb"
          >
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/${category?.slug ?? "game-labs"}`}>
              {category?.title ?? "Game Labs"}
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">
              {project?.title ??
                (location.pathname === "/raw-data"
                  ? "Raw data & captures"
                  : "Experiment")}
            </span>
          </nav>
        )}
        {isLegacy && project?.measurement && (
          <div className="portfolio-container">
            <MeasurementContext project={project} />
          </div>
        )}
        <div className={isLegacy ? "legacy-content" : undefined}>
          <Outlet />
        </div>
        {isLegacy && project && (
          <div className="portfolio-container legacy-up-next">
            <UpNext project={project} />
          </div>
        )}
      </main>
      <Footer />
      <div ref={pixels} className="pixel-layer" aria-hidden="true" />
    </div>
  );
}
