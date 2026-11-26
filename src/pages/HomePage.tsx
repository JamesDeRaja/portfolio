import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "../components/Seo";
import {
  CategoryEntrances,
  ContactPanel,
  ProjectCard,
  SectionHeading,
} from "../components/Portfolio";
import { portfolioProjects, resumeHref, siteDescription } from "../data/portfolio";
import { engineeringMethod } from "../data/editorial";
import { hiringProfile } from "../data/hiring";
import { CountUpMetric, FrameBudget, LiveExecutions } from "../components/Motion";

export default function HomePage() {
  const selectedSlugs = [
    "xr-stress-lab",
    "ecs-update-strategies",
    "sneaky-warrior-3d",
  ];
  const selectedProjects = selectedSlugs.flatMap((slug) =>
    portfolioProjects.filter((project) => project.slug === slug),
  );
  const yearsInProduction = new Date().getFullYear() - 2017;
  const yearsShippingGames = new Date().getFullYear() - 2013;
  return (
    <div className="portfolio-home recruiting-home">
      <Seo
        title="James De Raja — Senior Unity Engineer | XR & Performance"
        description={siteDescription}
        canonicalPath="/"
      />
      <div className="portfolio-container">
        <section className="home-hero" aria-labelledby="intro-title">
          <div className="hero-copy">
            <p className="eyebrow">
              Open to senior Unity / XR / Performance roles
            </p>
            <h1 id="intro-title">
              James De Raja<span>.</span>
            </h1>
            <p className="professional-headline">
              <span className="headline-line">
                <span>Games that ship.</span>
              </span>
              <span className="headline-line">
                <span className="headline-accent">Frames that hold up.</span>
              </span>
            </p>
            <p className="hero-description">
              I’ve built and shipped Unity mobile games since 2013: <strong>100+ released
              titles and 500K+ total downloads</strong>. My performance work explores
              CPU architecture, XR rendering, and frame pacing through controlled
              experiments and profiler captures. Alongside that, I build production
              systems at Zoho serving millions of daily workflows.
            </p>
            <LiveExecutions perDay={5_000_000} />
            <div className="hero-actions">
              <a href="#case-studies" className="button-primary">
                View Unity & XR work
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a
                href={resumeHref}
                className="text-link muted-link"
              >
                View Unity resume
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
            <ul className="hero-expertise" aria-label="Core engineering skills">
              {hiringProfile.skills.slice(0, 6).map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          </div>
          <aside className="hero-aside">
            <div className="portrait-frame">
              <img
                src="/images/james.jpg"
                alt="James De Raja"
                width="800"
                height="800"
              />
            </div>
            <div className="candidate-details">
              <p>
                <span>Current role</span>
                <strong>Member Leadership Staff</strong>
                <span>Zoho · Engineering</span>
              </p>
              <p>
                <span>Based in</span>
                <strong>{hiringProfile.location}</strong>
              </p>
              <a
                href="https://www.linkedin.com/in/james-de-raja/"
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn profile
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          </aside>
        </section>
        <section
          className="impact-section"
          aria-label="Selected game and performance results"
        >
          <dl className="hiring-impact">
            {hiringProfile.impact.map((metric) => (
              <div key={metric.label}>
                <dt>
                  {metric.label}
                  <span className="impact-context">{metric.context}</span>
                </dt>
                <dd>
                  <CountUpMetric value={metric.value} />
                  <Link
                    to={metric.href}
                    aria-label={`Evidence for ${metric.label}`}
                  >
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="proof-marquee" aria-label="Publisher pipelines and production experience">
          <div className="proof-marquee-track">
            {[0, 1].map((copy) =>
              hiringProfile.proofPoints.map((name) => (
                <span key={`${copy}-${name}`} aria-hidden={copy === 1}>
                  {name}
                </span>
              )),
            )}
          </div>
        </div>
        <nav className="home-index" aria-label="Homepage sections">
          <span className="eyebrow">A closer look</span>
          <a href="#case-studies">Selected work <ArrowRight size={14} /></a>
          <a href="#evidence">The evidence <ArrowRight size={14} /></a>
          <a href="#experience">Experience <ArrowRight size={14} /></a>
          <a href="#explore">All disciplines <ArrowRight size={14} /></a>
        </nav>
        <section className="home-work" id="case-studies">
          <SectionHeading
            eyebrow="Selected technical work"
            title="Shipped games. Measured performance."
          />
          <p className="section-introduction">Start with the XR rendering lab, compare four update architectures under the same 10K-entity workload, then explore a published mobile game. Research and shipped work are presented separately, with the conditions behind each result.</p>
          <div className="project-grid">
            {selectedProjects.map((project) => (
              <ProjectCard key={project.slug} project={project} visual />
            ))}
          </div>
        </section>
        <section className="evidence-feature" id="evidence">
          <SectionHeading eyebrow="Inside the performance work" title="Where did the frame time go?" href="/game-labs" linkLabel="Explore Game Labs" />
          <div className="evidence-spread">
            <Link to="/case-studies/xr-stress-lab" className="evidence-image"><img src="/case-studies/xr-stress-lab/overdraw-heatmap.png" alt="Unity overdraw heatmap revealing overlapping fragment work" loading="lazy" /><span>01 / Transparent overdraw · Unity XR</span></Link>
            <div className="evidence-explanation"><p className="eyebrow">Rendering cost, isolated</p><h3>A simple scene can hide an expensive frame.</h3><p>Stacked transparent layers repeatedly shade the same pixels. Stereo rendering and MSAA amplify the cost. The heatmap exposes the overlap; profiler captures and Frame Debugger explain the work behind it.</p><dl><div><dt>Recorded GPU delta</dt><dd>+7.27 <small>ms</small></dd></div><div><dt>Test conditions</dt><dd className="evidence-conditions">Stereo · MSAA 4×<br />201 transparent draws</dd></div></dl><Link className="text-link" to="/lab/overdraw-stereo">Read the experiment <ArrowRight size={16} /></Link></div>
          </div>
          <Link to="/case-studies/update-strategies-scale" className="architecture-strip"><div><p className="eyebrow">CPU architecture / Matched 10K-entity workload</p><h3>Same workload. Four ways to update it.</h3><p>Ten thousand entities, identical behaviour. Per-object updates, a central manager, lifecycle control, and ECS/DOTS each pay a very different price for the same frame. The captures show exactly where the time goes.</p><span className="text-link">Read the architecture study <ArrowUpRight size={16} /></span></div><div className="architecture-result"><strong>40 → 9.4 <small>ms</small></strong><span>Best reported frame-time comparison</span><FrameBudget rows={[{ label: "Slowest", ms: 40 }, { label: "ECS/DOTS", ms: 9.4 }]} /></div></Link>
        </section>
        <section className="engineering-method" id="approach">
          <div className="method-intro"><p className="eyebrow">One engineering mindset</p><h2>Different scale.<br />Same instinct.</h2><p>A workflow that runs five million times a day and a frame that has 16.7 milliseconds to finish have more in common than you’d think. Both punish guesswork.</p></div>
          <div>{engineeringMethod.map((item, index) => <article className="method-step" key={item.title}><span>0{index + 1}</span><div><h3>{item.title}</h3><p>{item.body}</p></div></article>)}</div>
        </section>
        <section
          id="hiring"
          className="hiring-section"
          aria-label="Experience aligned with your role"
        >
          <SectionHeading
            eyebrow="For Unity & XR hiring teams"
            title="Where I can contribute to your team."
          />
          <div className="role-grid">
            {hiringProfile.focusRoles.map((role) => (
              <Link key={role.title} to={role.href} className="role-card">
                <h3>
                  {role.title}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </h3>
                <p>{role.description}</p>
                <span>
                  Review relevant experience
                  <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
        <section
          className="career-section professional-experience"
          id="experience"
        >
          <SectionHeading
            eyebrow="Professional experience"
            title={`${yearsShippingGames} years shipping games. ${yearsInProduction} years at Zoho.`}
            href="/games"
            linkLabel="Explore game development"
          />
          <div className="experience-list">
            {[...hiringProfile.experience].reverse().map((item) => (
              <article className="experience-record" key={item.organization}>
                <div className="experience-meta">
                  <span>{item.period}</span>
                  <strong>{item.organization}</strong>
                  {item.organization === "AlphaDen" && (
                    <span>Independent work</span>
                  )}
                </div>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <ul>
                    {item.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                  <Link to={item.href} className="text-link">
                    {item.organization === "Zoho"
                      ? "Explore systems work"
                      : "Explore published games"}
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section
          id="explore"
          className="explore-section"
          aria-labelledby="explore-title"
        >
          <div className="explore-heading">
            <p className="eyebrow">Still curious?</p>
            <h2 id="explore-title">Pick a door. Every one leads somewhere worth reading.</h2>
          </div>
          <CategoryEntrances />
        </section>
        <ContactPanel />
      </div>
    </div>
  );
}
