import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { categories, portfolioProjects, resumeHref } from "../data/portfolio";

const navigationCategories = ["game-labs", "games", "zoho", "projects", "college"].flatMap(
  (slug) => categories.filter((category) => category.slug === slug),
);

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const activeProject = portfolioProjects.find((project) => `/projects/${project.slug}` === pathname || project.detailPath === pathname);
  const { theme, toggle } = useTheme();
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  return (
    <header className="site-header">
      <nav
        className="portfolio-container header-inner"
        aria-label="Main navigation"
      >
        <Link className="brand" to="/" aria-label="James De Raja — Home">
          <span className="brand-monogram">
            jd<span>.</span>
          </span>
          <span className="brand-name">James De Raja</span>
        </Link>
        <div className="desktop-navigation">
          {navigationCategories.map((category) => (
            <NavLink
              key={category.slug}
              to={`/${category.slug}`}
              className={({ isActive }) =>
                (activeProject ? activeProject.categories[0] === category.slug : isActive) ? "nav-link active" : "nav-link"
              }
            >
              {category.shortTitle}
            </NavLink>
          ))}
        </div>
        <div className="header-actions">
          <a
            className="header-contact"
            href="mailto:jamesderaja@gmail.com?subject=Engineering%20opportunity"
          >
            Contact
          </a>
          <a className="resume-link" href={resumeHref}>
            Resume
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <button
            type="button"
            className="icon-button"
            onClick={toggle}
            aria-label={
              theme === "light" ? "Switch to dark mode" : "Switch to light mode"
            }
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button
            ref={menuButton}
            type="button"
            className="icon-button mobile-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>
      {open && (
        <nav
          className="mobile-navigation portfolio-container"
          aria-label="Mobile navigation"
          id="mobile-navigation"
        >
          <NavLink to="/" onClick={() => setOpen(false)}>
            Home
          </NavLink>
          {navigationCategories.map((category) => (
            <NavLink
              key={category.slug}
              to={`/${category.slug}`}
              onClick={() => setOpen(false)}
            >
              {category.title}
              <ArrowUpRight size={17} aria-hidden="true" />
            </NavLink>
          ))}
          <a href={resumeHref}>
            Resume
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
          <a href="mailto:jamesderaja@gmail.com">
            Contact
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </nav>
      )}
    </header>
  );
}
