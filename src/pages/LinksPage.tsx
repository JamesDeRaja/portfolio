import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "../components/Seo";
import { collectionBanners } from "../data/collectionBanners";
import { portfolioProjects, projectHref } from "../data/portfolio";
import "./links.css";

const featured = {
  slug: "chess",
  description: "Shuffled openings on a 5×6 board.",
  action: "Play Pocket Shuffle Chess",
};

const moreProjects = [
  { slug: "castlewar", description: "Build a toy-brick castle and blast through enemy forts." },
  { slug: "break-the-news", description: "Send a surprise they can smash open." },
];

function ProjectCard({
  slug,
  description,
  action,
  primary = false,
}: (typeof moreProjects)[number] & { action?: string; primary?: boolean }) {
  const project = portfolioProjects.find((entry) => entry.slug === slug);
  if (!project) return null;

  const artwork = collectionBanners[slug] ?? project.media;

  return (
    <li>
      <a
        className={primary ? "bio-card bio-card--featured" : "bio-card"}
        href={project.links?.[0]?.href ?? projectHref(project)}
      >
        {artwork && (
          <img className="bio-card__image" src={artwork.src} alt="" decoding="async" />
        )}
        <div className="bio-card__body">
          <div>
            {primary && <p className="bio-card__label">Featured game</p>}
            <h2>{project.title}</h2>
            <p className="bio-card__description">{description}</p>
            {action && (
              <span className="bio-card__action">
                {action}
                <ArrowUpRight size={16} aria-hidden="true" />
              </span>
            )}
          </div>
          {!primary && <ArrowUpRight className="bio-card__arrow" size={20} aria-hidden="true" />}
        </div>
      </a>
    </li>
  );
}

export default function LinksPage() {
  return (
    <div className="bio-links">
      <Seo
        title="Games & Projects | James De Raja"
        description="Play Pocket Shuffle Chess and CastleWar, or make a surprise with Break the News."
        canonicalPath="/links"
        ogImage={collectionBanners[featured.slug]?.src}
      />
      <div className="bio-links__content">
        <main>
          <header className="bio-links__header">
            <p>James De Raja</p>
            <h1>Games &amp; projects</h1>
          </header>
          <ul className="bio-links__list">
            <ProjectCard {...featured} primary />
            {moreProjects.map((project) => <ProjectCard key={project.slug} {...project} />)}
          </ul>
        </main>
        <footer className="bio-links__footer">
          <nav aria-label="More from James De Raja">
            <Link to="/projects">Other projects</Link>
            <Link to="/games">Other games</Link>
            <Link to="/">Full profile</Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
