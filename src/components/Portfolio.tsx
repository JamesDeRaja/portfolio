import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Beaker,
  Blocks,
  Gamepad2,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import type {
  PortfolioCategory,
  PortfolioProject,
  PortfolioSection,
} from "../types";
import { categories, portfolioProjects, projectHref } from "../data/portfolio";

import { sectionAnchor } from "./ReadingGuide";
import { hiringProfile } from "../data/hiring";
import { projectHooks } from "../data/editorial";

const icons = {
  games: Gamepad2,
  labs: Beaker,
  systems: Blocks,
  projects: Sparkles,
  college: GraduationCap,
};
export function CategoryIcon({
  category,
  size = 22,
}: {
  category: PortfolioCategory;
  size?: number;
}) {
  const Icon = icons[category.icon];
  return <Icon size={size} strokeWidth={1.5} aria-hidden="true" />;
}
export function CategoryEntrances() {
  return (
    <div className="area-grid">
      {categories.map((category, i) => (
        <Link
          key={category.slug}
          to={`/${category.slug}`}
          className={`area-link accent-${category.accent}`}
        >
          <div className="flex items-center justify-between">
            <span className="area-number">0{i + 1}</span>
            <CategoryIcon category={category} />
          </div>
          <div>
            <h3>{category.title}</h3>
            <p>{category.summary}</p>
          </div>
          <span className="area-arrow">
            <ArrowUpRight size={19} aria-hidden="true" />
            <span className="sr-only">Explore {category.title}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
export function MeasurementContext({ project }: { project: PortfolioProject }) {
  if (!project.measurement) return null;
  return (
    <p className="measurement-context">
      <strong>Test context</strong> {project.measurement.workload}.{" "}
      {project.measurement.conditions}.{" "}
      <span>
        Hardware:{" "}
        {project.measurement.hardware ??
          "not documented in the published notes"}
        .
      </span>
    </p>
  );
}

export function ProjectCard({
  project,
  visual = true,
}: {
  project: PortfolioProject;
  visual?: boolean;
}) {
  const category = categories.find(
    (item) => item.slug === project.categories[0],
  );
  return (
    <article className={`project-card accent-${category?.accent ?? "orange"}`}>
      {visual && (
        <Link
          to={projectHref(project)}
          className={`project-visual media-${project.media?.fit ?? "cover"}`}
          tabIndex={-1}
          aria-hidden="true"
        >
          {project.media ? (
            <img
              src={project.media.src}
              alt=""
              loading="lazy"
              width="720"
              height="400"
            />
          ) : project.slug === "zoho-integration-platforms" ? (
            <div className="systems-art">
              <span>PLATFORM / SCALE</span>
              <div className="system-nodes">
                <span>CRM</span>
                <ArrowRight size={20} />
                <span>FLOW</span>
                <ArrowRight size={20} />
                <span>APIs</span>
              </div>
              <strong>
                5M+<small>daily executions</small>
              </strong>
            </div>
          ) : (
            <div className="tool-art">
              <span>FormTime Machine</span>
              <div>
                <span>Application draft</span>
                <span>Saved locally</span>
              </div>
              <div>
                <span>Profile update</span>
                <span>Saved locally</span>
              </div>
              <p>
                Pick up where you left off. <ArrowUpRight size={16} />
              </p>
            </div>
          )}
          {project.media?.caption && (
            <span className="media-caption">{project.media.caption}</span>
          )}
        </Link>
      )}
      <div className="project-body">
        <div className="project-meta">
          <span>{category?.title}</span>
          {project.status && (
            <span className="status-label">{project.status}</span>
          )}
          {project.detailsPending && (
            <span className="status-label">Details coming soon</span>
          )}
        </div>
        <h3>
          <Link to={projectHref(project)}>
            {project.title}
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
        </h3>
        {projectHooks[project.slug] && (
          <p className="project-hook">{projectHooks[project.slug]}</p>
        )}
        <p>{project.summary}</p>
        <MeasurementContext project={project} />
        {project.tags.length > 0 && (
          <ul className="tag-list" aria-label="Technologies and topics">
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}
        <div className="project-card-actions">
          <Link className="text-link" to={projectHref(project)}>
            {project.detailsPending ? "Project overview" : "Explore project"}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          {project.preview && (
            <Link
              className="text-link"
              to={`${projectHref(project)}#live-preview`}
            >
              {project.categories.includes("games")
                ? "Play preview"
                : "Try preview"}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
/** A single, curiosity-led link to the next project in the same discipline. */
export function UpNext({ project }: { project: PortfolioProject }) {
  const primary = project.categories[0];
  const siblings = portfolioProjects.filter((item) =>
    item.categories.includes(primary),
  );
  if (siblings.length < 2) return null;
  const next =
    siblings[(siblings.findIndex((item) => item.slug === project.slug) + 1) %
      siblings.length];
  return (
    <Link to={projectHref(next)} className="up-next">
      <span className="eyebrow">Up next</span>
      <p className="up-next-hook">{projectHooks[next.slug] ?? next.summary}</p>
      <span className="up-next-title">
        {next.title}
        <ArrowRight size={22} aria-hidden="true" />
      </span>
    </Link>
  );
}
export function StorySections({ sections }: { sections: PortfolioSection[] }) {
  return (
    <div className="story-sections">
      {sections.map((section, i) => (
        <section key={section.title} id={sectionAnchor(section.title)} className="story-row">
          <span className="story-index" aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h2>{section.title}</h2>
          <div>
            <p>{section.body}</p>
            {section.points && (
              <ul className="story-points">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
export function ContactPanel() {
  return (
    <section className="contact-panel" id="contact">
      <div>
        <p className="eyebrow">Unity & XR opportunities</p>
        <h2>
          Building a game where every frame matters?{" "}
          <span>Let’s talk.</span>
        </h2>
        <p className="contact-description">
          Open to senior Unity, XR performance, and rendering roles.
          Available for remote opportunities worldwide and international relocation.
        </p>
        <a className="contact-email" href={hiringProfile.contactHref}>
          {hiringProfile.email}
        </a>
      </div>
    </section>
  );
}
export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {href && (
        <Link className="text-link" to={href}>
          {linkLabel ?? "Explore"}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
export function ExploreLink() {
  return (
    <a href="#explore" className="text-link">
      Find your starting point
      <ArrowDown size={16} aria-hidden="true" />
    </a>
  );
}
