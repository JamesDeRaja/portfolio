import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

interface PageHeroProps {
  backHref: string;
  backLabel: string;
  category: string;
  title: string;
  subtitle?: string;
  description?: string;
  chips?: string[];
  metric?: string;
  metricLabel?: string;
}

export default function PageHero({
  backHref,
  backLabel,
  category,
  title,
  subtitle,
  description,
  chips = [],
  metric,
  metricLabel,
}: PageHeroProps) {
  return (
    <header className="study-hero mb-12">
      <Link to={backHref} className="text-link mb-8">
        <ArrowLeft size={14} aria-hidden="true" />
        {backLabel}
      </Link>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <span className="eyebrow">{category}</span>
        {chips.map((chip) => (
          <span key={chip} className="study-chip">
            {chip}
          </span>
        ))}
      </div>
      <h1 className="text-3xl font-medium tracking-tight text-white sm:text-4xl">
        {title}
      </h1>
      {subtitle && <p className="mt-3 text-sm text-neon">{subtitle}</p>}
      {description && (
        <p className="mt-5 max-w-2xl text-sm text-slate-300 leading-relaxed">
          {description}
        </p>
      )}
      {metric && (
        <div className="study-metric">
          <span>{metric}</span>
          {metricLabel && <p>{metricLabel}</p>}
        </div>
      )}
      <div className="mt-8 divider-glow" />
    </header>
  );
}
