import { collectionBanners } from "../data/collectionBanners";
import ProjectShowcase from "../components/ProjectShowcase";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import {
  CategoryIcon,
  ContactPanel,
  ProjectCard,
  SectionHeading,
  StorySections,
} from "../components/Portfolio";
import { Seo } from "../components/Seo";
import { labLinks, portfolioProjects, projectHref } from "../data/portfolio";
import { breadcrumbs, categoryTitles, personId, siteUrl } from "../data/seo";
import { disciplineGuides } from "../data/editorial";
import { ReadingGuide } from "../components/ReadingGuide";
import type { PortfolioCategory } from "../types";

export default function CategoryPage({
  category,
}: {
  category: PortfolioCategory;
}) {
  const isGames = category.slug === "games";
  const collectionFirst = isGames || category.slug === "projects";
  const projects = portfolioProjects.filter((project) =>
    project.categories.includes(category.slug),
  ).map((project) =>
    collectionFirst && collectionBanners[project.slug]
      ? { ...project, media: collectionBanners[project.slug] }
      : project,
  );
  const guide = disciplineGuides[category.slug];
  const metrics = category.metrics.length > 0 && (
        <dl className="metrics-grid">
          {category.metrics.map((metric) => (
            <div key={metric.label}>
              <dt>{metric.label}</dt>
              <dd>
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      );
  return (
    <div
      className={`portfolio-container category-page accent-${category.accent}`}
    >
      <Seo
        title={categoryTitles[category.slug] ?? `${category.title} — James De Raja`}
        description={category.description}
        canonicalPath={`/${category.slug}`}
        structuredData={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: category.title,
            description: category.description,
            author: { "@id": personId },
            mainEntity: {
              "@type": "ItemList",
              itemListElement: projects.map((project, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: project.title,
                url: new URL(projectHref(project), siteUrl).href,
              })),
            },
          },
          breadcrumbs([{ name: category.title, path: `/${category.slug}` }]),
        ]}
      />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{category.title}</span>
      </nav>
      {isGames ? <ProjectShowcase projects={projects} /> : <header className="category-hero">
        <div>
          <p className="eyebrow">{category.eyebrow}</p>
          <h1>{category.headline}</h1>
          <p className="category-description">{category.description}</p>
        </div>
        <span className="category-symbol">
          <CategoryIcon category={category} size={68} />
        </span>
      </header>}
      {!collectionFirst && metrics}
      {!collectionFirst && <>
      {guide && <section className="discipline-intro">
        <div><p className="eyebrow">Behind the work</p><h2>{guide.title}</h2><p>{guide.body}</p></div>
        <ol className="process-list">{guide.steps.map((step, i) => <li key={step}><span>0{i + 1}</span>{step}</li>)}</ol>
      </section>}
      <div className="editorial-layout category-narrative">
        <ReadingGuide sections={category.sections} label="The bigger picture" />
        <StorySections sections={category.sections} />
      </div>
      </>}
      {projects.length > 0 && (
        <section className="category-projects" id="project-collection">
          <SectionHeading
            eyebrow={
              category.slug === "zoho"
                ? "Selected engineering work"
                : "Explore the work"
            }
            title={
              category.slug === "games"
                ? "From shipped titles to what’s next."
                : category.slug === "game-labs"
                  ? "The experiments behind the numbers."
                  : category.slug === "projects"
                    ? "Explore the projects."
                    : category.slug === "college"
                      ? "Early games. Real players."
                      : "Inside the systems people depend on."
            }
          />
          {guide && <p className="section-introduction">{guide.takeaway}</p>}
          <div className="project-grid">
            {projects.map((project) => (
              <ProjectCard
                key={project.slug}
                project={project}
                visual={Boolean(project.media)}
              />
            ))}
          </div>
        </section>
      )}
      {collectionFirst && metrics}
      {collectionFirst && <>
      {guide && <section className="discipline-intro">
        <div><p className="eyebrow">Behind the work</p><h2>{guide.title}</h2><p>{guide.body}</p></div>
        <ol className="process-list">{guide.steps.map((step, i) => <li key={step}><span>0{i + 1}</span>{step}</li>)}</ol>
      </section>}
      <div className="editorial-layout category-narrative">
        <ReadingGuide sections={category.sections} label="The bigger picture" />
        <StorySections sections={category.sections} />
      </div>
      </>}
      {category.slug === "game-labs" && (
        <section className="experiment-section">
          <SectionHeading
            eyebrow="Go deeper"
            title="Inside the lab."
            href="/raw-data"
            linkLabel="Raw data & captures"
          />
          <div className="experiment-grid">
            {labLinks.map((lab) => (
              <Link to={lab.href} key={lab.href}>
                {lab.title}
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}
      {category.slug === "games" && (
        <Link to="/game-labs" className="related-banner">
          <div>
            <p className="eyebrow">Looking for the technical details?</p>
            <h2>Want to see why the frames are fast? Step into Game Labs.</h2>
          </div>
          <ArrowRight size={26} aria-hidden="true" />
        </Link>
      )}
      <ContactPanel />
    </div>
  );
}
