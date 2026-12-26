import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { categories, portfolioProjects, resumeHref } from "../data/portfolio";
import { hiringProfile } from "../data/hiring";
import ContactCard from "./ContactCard";
import { leaveInPixels } from "../utils/pixelSwap";

const navigationCategories = ["game-labs", "games", "zoho", "projects", "college"].flatMap(
  (slug) => categories.filter((category) => category.slug === slug),
);

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname, key } = useLocation();
  const activeProject = portfolioProjects.find((project) => `/projects/${project.slug}` === pathname || project.detailPath === pathname);
  const { theme, toggle } = useTheme();
  const menuButton = useRef<HTMLButtonElement>(null);
  const contactLink = useRef<HTMLAnchorElement>(null);
  /** Where the contact card was opened from, while it is open. */
  const [contact, setContact] = useState<[number, number] | null>(null);
  const contactCard = useRef<HTMLDivElement>(null);
  const dismissContact = useCallback(() => {
    if (contact && contactCard.current) leaveInPixels(contactCard.current, contact);
    setContact(null);
  }, [contact]);
  const closeContact = useCallback(() => {
    dismissContact();
    contactLink.current?.focus({ preventScroll: true });
  }, [dismissContact]);
  const toggleContact = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    setOpen(false);
    if (contact) dismissContact();
    else setContact([box.left + box.width / 2, box.bottom]);
  };
  // Closes along with the page it was opened on, so both leave together.
  useLayoutEffect(() => {
    setOpen(false);
    setContact(null);
  }, [key]);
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
          {navigationCategories.map((category) => {
            const active = (activeProject?.categories[0] ?? pathname.slice(1)) === category.slug;
            return (
              <NavLink key={category.slug} to={`/${category.slug}`} className={active ? "nav-link active" : "nav-link"}>
                {category.shortTitle}
                {active && <span className="nav-marker" aria-hidden="true" />}
              </NavLink>
            );
          })}
        </div>
        <div className="header-actions">
          <a
            ref={contactLink}
            className="header-contact"
            href={hiringProfile.contactHref}
            onClick={toggleContact}
            aria-expanded={contact !== null}
            data-opens-contact=""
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
            onClick={() => {
              dismissContact();
              setOpen((value) => !value);
            }}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>
      {open && (
        <nav
          className="mobile-navigation"
          aria-label="Mobile navigation"
          id="mobile-navigation"
        >
          <NavLink to="/">
            Home
          </NavLink>
          {navigationCategories.map((category) => (
            <NavLink
              key={category.slug}
              to={`/${category.slug}`}
            >
              {category.title}
              <ArrowUpRight size={17} aria-hidden="true" />
            </NavLink>
          ))}
          <a href={resumeHref}>
            Resume
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
          <a href={hiringProfile.contactHref} onClick={toggleContact} data-opens-contact="">
            Contact
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </nav>
      )}
      {contact && <ContactCard card={contactCard} from={contact} onClose={closeContact} />}
    </header>
  );
}
