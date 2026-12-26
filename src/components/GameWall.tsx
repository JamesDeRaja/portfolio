import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { portfolioProjects, projectHref } from "../data/portfolio";
import type { PortfolioProject } from "../types";
import Picture from "./Picture";

const browserGames = [
  "castlewar",
  "wrecksite",
  "chess-mosaic",
  "chess",
  "switch-gremlin",
  "bunk",
];
const storeGames = ["sneaky-warrior-3d", "bolt-pop-3d", "snake-hole-puzzle"];

const pick = (slugs: string[]) =>
  slugs.flatMap((slug) => portfolioProjects.filter((project) => project.slug === slug));

function GameTile({ game, large }: { game: PortfolioProject; large?: boolean }) {
  const launch = game.links?.[0];
  const inBrowser = launch?.label.startsWith("Play ");
  return (
    <article className={large ? "game-tile is-large" : "game-tile"}>
      <Link to={projectHref(game)} className="game-art" tabIndex={-1} aria-hidden="true">
        {game.media && (
          <Picture src={game.media.src} alt="" sizes={large ? "(max-width: 760px) 92vw, 850px" : "(max-width: 760px) 46vw, 420px"} loading="lazy" width="1280" height="720" />
        )}
      </Link>
      <div className="game-caption">
        <h3>
          <Link to={projectHref(game)}>{game.title}</Link>
        </h3>
        {launch && (
          <a
            href={launch.href}
            target="_blank"
            rel="noopener noreferrer"
            className="game-play"
            aria-label={inBrowser ? launch.label : `${game.title} on ${launch.label}`}
          >
            {inBrowser ? "Play" : launch.label}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        )}
      </div>
      {large && <p>{game.summary}</p>}
    </article>
  );
}

export default function GameWall() {
  return (
    <div className="game-wall">
      <div className="game-grid">
        {pick(browserGames).map((game, index) => (
          <GameTile key={game.slug} game={game} large={index === 0} />
        ))}
      </div>
      <div className="store-grid">
        {pick(storeGames).map((game) => (
          <GameTile key={game.slug} game={game} />
        ))}
      </div>
    </div>
  );
}
