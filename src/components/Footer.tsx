import { ArrowUpRight } from "lucide-react";
import { categories } from "../data/portfolio";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="portfolio-container">
        <div className="footer-top">
          <Link to="/" className="brand">
            <span className="brand-monogram">
              jd<span>.</span>
            </span>
            <span className="brand-name">James De Raja</span>
          </Link>
          <p>Unity · XR · Performance engineering</p>
          <div className="footer-links">
            <a href="mailto:jamesderaja@gmail.com">
              Email
              <ArrowUpRight size={13} />
            </a>
            <a
              href="https://www.linkedin.com/in/james-de-raja/"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
              <ArrowUpRight size={13} />
            </a>
            <a
              href="https://github.com/JamesDeRaja"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
              <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span suppressHydrationWarning>© {new Date().getFullYear()} James De Raja</span>
          <nav aria-label="Footer navigation">
            {categories.map((category) => (
              <Link key={category.slug} to={`/${category.slug}`}>
                {category.title}
              </Link>
            ))}
          </nav>
          <span>Chennai, India</span>
        </div>
      </div>
    </footer>
  );
}
