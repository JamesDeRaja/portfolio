import LivePreview from "../components/LivePreview";
import { ArrowUpRight } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ContactPanel, ProjectCard, StorySections, UpNext } from "../components/Portfolio";
import { Seo } from "../components/Seo";
import { categories, portfolioProjects, projectHref } from "../data/portfolio";
import { projectStories, projectEvidence, projectFlows } from "../data/editorial";
import { ReadingGuide } from "../components/ReadingGuide";
import ShareButton from "../components/ShareButton";
import { breadcrumbs, personId, shareImage, siteUrl } from "../data/seo";
import NotFoundPage from "./NotFoundPage";
import Picture from "../components/Picture";

export default function ProjectPage() {
  const { slug } = useParams();
  const project = portfolioProjects.find((item) => item.slug === slug);
  if (!project) return <NotFoundPage />;
  if (project.detailPath) return <Navigate to={projectHref(project)} replace />;
  const memberships = categories.filter((category) =>
    project.categories.includes(category.slug),
  );
  const primary = memberships[0];
  const isBrowserGame = project.tags.includes("Browser game");
  const pageUrl = `${siteUrl}/projects/${project.slug}`;
  const evidence = projectEvidence[project.slug];
  const flow = projectFlows[project.slug];
  const sections = projectStories[project.slug] ?? project.sections ?? [];
  const related = portfolioProjects.filter((item) => item.slug !== project.slug && item.categories.some((slug) => project.categories.includes(slug))).slice(0, 2);
  return (
    <div
      className={`portfolio-container project-page accent-${primary?.accent ?? "orange"}`}
    >
      <Seo
        title={isBrowserGame ? `${project.title} — Browser Game by James De Raja` : `${project.title} — James De Raja`}
        description={project.summary}
        ogImage={shareImage(project.media?.src)}
        canonicalPath={`/projects/${project.slug}`}
        structuredData={[
          {
            "@context": "https://schema.org",
            "@type": project.categories.includes("games") ? "VideoGame" : "CreativeWork",
            name: project.title,
            description: project.summary,
            url: pageUrl,
            image: new URL(shareImage(project.media?.src), siteUrl).href,
            keywords: project.tags.join(", "),
            ...(isBrowserGame && { gamePlatform: "Web browser" }),
            author: { "@id": personId },
          },
          breadcrumbs([
            ...(primary ? [{ name: primary.title, path: `/${primary.slug}` }] : []),
            { name: project.title, path: `/projects/${project.slug}` },
          ]),
        ]}
      />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        {primary && (
          <>
            <Link to={`/${primary.slug}`}>{primary.title}</Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span aria-current="page">{project.title}</span>
      </nav>
      <header className="category-hero">
        <div>
          <p className="eyebrow">
            {primary?.title} {project.status && ` / ${project.status}`}
          </p>
          <h1>{project.title}</h1>
          <p className="category-description">{project.summary}</p>
          {project.tags.length > 0 && (
            <ul className="tag-list mt-6">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          )}
          {!project.detailsPending && (
            <div className="project-actions">
              {project.preview && (
                <a className="button-primary project-launch-button" href={project.preview.url} target="_blank" rel="noopener noreferrer">
                  {project.preview.label} — new tab
                  <ArrowUpRight size={20} aria-hidden="true" />
                </a>
              )}
              {project.links?.filter((link) => link.href !== project.preview?.url).map((link) => (
                <a
                  className={project.preview ? "text-link" : "button-primary"}
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {link.label}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              ))}
              <ShareButton title={project.title} text={`${project.title}: ${project.summary}`} url={pageUrl} />
            </div>
          )}
        </div>
      </header>
      <div className="project-brief" aria-label="Project overview">
        <div><span className="eyebrow">Discipline</span><p>{primary?.title}</p></div>
        <div><span className="eyebrow">Focus</span><p>{project.tags.join(" · ")}</p></div>
        <div><span className="eyebrow">Inside the project</span><p>{sections.length} {sections.length === 1 ? "section" : "sections"} · context, approach & outcomes</p></div>
      </div>
      {project.media && (
        <figure className="detail-media">
          <Picture
            src={project.media.src}
            alt={project.media.alt}
            sizes="(max-width: 760px) 92vw, 1200px"
            width="800"
            height="500"
          />
          <figcaption>{project.media.caption ?? project.media.alt}</figcaption>
        </figure>
      )}
      {evidence && <dl className="project-evidence">{evidence.map((metric) => <div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl>}
      {flow && <figure className="project-flow"><h2>{flow.title}</h2><ol>{flow.steps.map((step, i) => <li key={step.title}><span className="eyebrow">0{i + 1}</span><h3>{step.title}</h3><p>{step.body}</p></li>)}</ol><figcaption>{flow.caption}</figcaption></figure>}
      <div className="editorial-layout">
        <ReadingGuide sections={sections} />
        <StorySections sections={sections} />
      </div>
      {project.preview && <LivePreview key={project.slug} project={project} />}
      {project.gallery?.map((media) => (
        <figure className="detail-media" key={media.src}>
          <Picture
            src={media.src}
            alt={media.alt}
            sizes="(max-width: 760px) 92vw, 1200px"
            loading="lazy"
            width="800"
            height="500"
          />
          <figcaption>{media.caption ?? media.alt}</figcaption>
        </figure>
      ))}
      {project.detailsPending && (
        <section className="pending-project">
          <p className="eyebrow">More to come</p>
          <h2>Details coming soon.</h2>
          <p>
            The project overview and links will be added when they’re ready to
            share.
          </p>
        </section>
      )}
      <UpNext project={project} />
      <nav className="project-memberships" aria-label="Explore related areas">
        <span>Explore more in</span>
        {memberships.map((category) => (
          <Link
            className="text-link"
            key={category.slug}
            to={`/${category.slug}`}
          >
            {category.title}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        ))}
      </nav>
      {related.length > 0 && <section className="related-projects">
        <p className="eyebrow">Keep exploring</p>
        <h2>If you liked this, you might like these.</h2>
        <div className="project-grid">{related.map((item) => <ProjectCard key={item.slug} project={item} />)}</div>
      </section>}
      <ContactPanel />
    </div>
  );
}
