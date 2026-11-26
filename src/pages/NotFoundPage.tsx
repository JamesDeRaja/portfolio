import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Seo } from '../components/Seo';
import { ProjectCard } from '../components/Portfolio';
import { portfolioProjects } from '../data/portfolio';

const detours = ['ecs-update-strategies', 'zoho-creator-reliability', 'chess'];

export default function NotFoundPage() {
  const suggestions = detours.flatMap((slug) => portfolioProjects.filter((project) => project.slug === slug));
  return (
    <div className="portfolio-container not-found">
      <Seo
        title="Page Not Found — James De Raja"
        description="The page you're looking for doesn't exist."
        canonicalPath="/404"
        noindex
      />
      <header className="category-hero">
        <div>
          <p className="eyebrow">Error <span className="not-found-code">404</span></p>
          <h1>This page dropped a frame.</h1>
          <p className="category-description">
            Whatever was here has moved or never existed. Since you’re already off the beaten path, here are three detours worth
            taking.
          </p>
          <div className="project-actions">
            <Link to="/" className="button-primary">
              <ArrowLeft size={16} aria-hidden="true" />
              Back to the start
            </Link>
          </div>
        </div>
      </header>
      <div className="project-grid">
        {suggestions.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>
      <div className="pb-20" />
    </div>
  );
}
