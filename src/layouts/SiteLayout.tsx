import { useLayoutEffect, useRef } from "react";
import { Link, Outlet, useLocation, useNavigationType } from "react-router-dom";
import { MeasurementContext, UpNext } from "../components/Portfolio";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { ScrollProgress, useScrollReveal, useSpotlight } from "../components/Motion";
import { categories, portfolioProjects } from "../data/portfolio";

export default function SiteLayout() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const main = useRef<HTMLElement>(null);
  useScrollReveal(location.pathname);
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
  useLayoutEffect(() => {
    const key = location.key;
    const frame = requestAnimationFrame(() => {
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
      if (target) target.scrollIntoView();
      else
        window.scrollTo({
          top: navigationType === "POP" ? (positions.current.get(key) ?? 0) : 0,
          behavior: "instant",
        });
      if (navigationType !== "POP")
        main.current?.focus({ preventScroll: true });
    });
    const savedPositions = positions.current;
    return () => {
      savedPositions.set(key, window.scrollY);
      cancelAnimationFrame(frame);
    };
  }, [location.key, location.hash, navigationType]);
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
    </div>
  );
}
