import { useEffect, useRef, useState } from 'react';
import type { PortfolioSection } from '../types';

export function sectionAnchor(title: string) {
  return `story-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}`;
}

/** How long the page may take to get to a picked section. */
const PICK_MS = 1500;

export function ReadingGuide({ sections, label = 'On this page' }: { sections: PortfolioSection[]; label?: string }) {
  const [active, setActive] = useState(-1);
  // The section just picked stays marked, even one too near the end to reach the top of the screen.
  const picked = useRef(-Infinity);
  const ids = sections.map((section) => sectionAnchor(section.title)).join('|');

  // Highlight the section currently being read.
  useEffect(() => {
    const targets = ids.split('|').map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (!targets.length || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && performance.now() - picked.current > PICK_MS) setActive(targets.indexOf(entry.target as HTMLElement));
        }
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);

  if (!sections.length) return null;
  const progress = active < 0 ? 0 : (active + 1) / sections.length;
  return (
    <nav className="reading-guide" aria-label={label}>
      <p className="eyebrow">{label}</p>
      <span className="reading-guide-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </span>
      <ol>
        {sections.map((section, index) => (
          <li key={section.title} className={index === active ? 'active' : index < active ? 'read' : undefined}>
            <a
              href={`#${sectionAnchor(section.title)}`}
              onClick={() => {
                picked.current = performance.now();
                setActive(index);
              }}
              aria-current={index === active ? 'true' : undefined}>
              <span>{String(index + 1).padStart(2, '0')}</span>{section.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
