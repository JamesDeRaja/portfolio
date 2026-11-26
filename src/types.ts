export type WorkProject = {
  id: string;
  title: string;
  summary: string;
  highlights: string[];
  impact: string[];
  caseStudyUrl: string;
  repoUrl: string;
  featured?: boolean;
  images?: string[];
};

export type ExperimentSpecData = {
  goal: string;
  toggles: string[];
  controls?: string[];
  metrics: string[];
  hypothesis: string;
  notes: string[];
};

export type Experiment = {
  id: string;
  title: string;
  spec: ExperimentSpecData;
};

export type ResultRow = {
  experiment: string;
  baseline: string;
  stress: string;
  bottleneck: string;
  rootCause: string;
  mitigation: string;
};

export type WritingPost = {
  title: string;
  excerpt: string;
  readTime: string;
  slug: string;
  date: string;
};

export type PortfolioMetric = { value: string; label: string };
export type PortfolioSection = {
  title: string;
  body: string;
  points?: string[];
};
export type PortfolioCategory = {
  slug: string;
  title: string;
  shortTitle: string;
  eyebrow: string;
  headline: string;
  description: string;
  summary: string;
  accent: "orange" | "blue" | "green" | "purple" | "rose";
  icon: "games" | "labs" | "systems" | "projects" | "college";
  metrics: PortfolioMetric[];
  sections: PortfolioSection[];
};
export type PortfolioMedia = {
  src: string;
  alt: string;
  fit?: "cover" | "contain";
  caption?: string;
};
export type PortfolioProject = {
  slug: string;
  title: string;
  summary: string;
  categories: string[];
  tags: string[];
  status?: "In development" | "Prototype" | "Released" | "Archived";
  detailsPending?: boolean;
  measurement?: { workload: string; conditions: string; hardware?: string };
  featured?: boolean;
  current?: boolean;
  detailPath?: string;
  legacyPaths?: string[];
  media?: PortfolioMedia;
  gallery?: PortfolioMedia[];
  preview?: {
    label: string;
    url: string;
    src?: string;
    localSrc?: string;
    isolated?: boolean;
  };
  links?: { label: string; href: string }[];
  sections?: PortfolioSection[];
};
