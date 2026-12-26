import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "../components/Seo";
import {
  CategoryEntrances,
  ContactPanel,
  SectionHeading,
} from "../components/Portfolio";
import BlockOpening from "../components/BlockOpening";
import Collapse from "../components/Collapse";
import DrawCallDemo from "../components/DrawCallDemo";
import FrameLedger from "../components/FrameLedger";
import GameWall from "../components/GameWall";
import { siteDescription } from "../data/portfolio";
import { personId, siteUrl } from "../data/seo";
import { engineeringMethod } from "../data/editorial";
import { hiringProfile } from "../data/hiring";
import NameWall from "../components/NameWall";
import { FrameBudget, LiveExecutions } from "../components/Motion";
import Picture from "../components/Picture";

export default function HomePage() {
  const yearsInProduction = new Date().getFullYear() - 2017;
  const yearsShippingGames = new Date().getFullYear() - 2013;
  return (
    <div className="portfolio-home">
      <Seo
        title="James De Raja — Senior Unity Engineer | XR & Performance"
        description={siteDescription}
        canonicalPath="/"
        structuredData={[
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "James De Raja",
            url: siteUrl,
            author: { "@id": personId },
          },
          {
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            url: siteUrl,
            mainEntity: { "@id": personId },
          },
        ]}
      />
      <BlockOpening />

      <section className="portfolio-container profile" aria-label="About James">
        <img
          className="profile-portrait"
          src="/images/james.jpg"
          alt="James De Raja"
          width="800"
          height="800"
          loading="lazy"
        />
        <div className="profile-copy">
          <p className="profile-lead">
            I’ve built and shipped Unity mobile games since 2013. My performance
            work explores CPU architecture, XR rendering, and frame pacing
            through controlled experiments and profiler captures.
          </p>
          <p className="profile-more">
            Alongside that, I build production systems at Zoho serving millions
            of daily workflows. I’m open to senior Unity, XR, and performance
            roles.
          </p>
          <dl className="profile-facts">
            <div>
              <dt>Current role</dt>
              <dd>{hiringProfile.currentRole}</dd>
            </div>
            <div>
              <dt>Based in</dt>
              <dd>{hiringProfile.location}</dd>
            </div>
            <div>
              <dt>Publisher pipelines</dt>
              <dd>Voodoo, Lion Studios, Supersonic</dd>
            </div>
          </dl>
          <a
            className="text-link"
            href="https://www.linkedin.com/in/james-de-raja/"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn profile
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section
        className="portfolio-container"
        aria-label="Selected game and performance results"
      >
        <dl className="impact">
          {hiringProfile.impact.map((metric) => (
            <div key={metric.label}>
              <dt>
                <Link to={metric.href}>
                  {metric.label}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
                <span>{metric.context}</span>
              </dt>
              <dd>
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="portfolio-container home-section" id="case-studies">
        <div className="home-heading" id="evidence">
          <h2>
            Where did the frame time go?
          </h2>
          <p>
            Four controlled Unity experiments, measured before and after. Pick
            the refresh rate you need to hit and see which ones still fit.
          </p>
        </div>
        <FrameLedger />

        <article className="study">
          <Link
            to="/case-studies/xr-stress-lab"
            className="study-image"
            tabIndex={-1}
            aria-hidden="true"
          >
            <Picture
              src="/case-studies/xr-stress-lab/overdraw-heatmap.png"
              sizes="(max-width: 860px) 92vw, 720px"
              alt=""
              loading="lazy"
              width="584"
              height="374"
            />
          </Link>
          <div className="study-copy">
            <h3>A simple scene can hide an expensive frame.</h3>
            <p>
              Stacked transparent layers repeatedly shade the same pixels.
              Stereo rendering and MSAA amplify the cost. The heatmap exposes
              the overlap; profiler captures and Frame Debugger explain the work
              behind it.
            </p>
            <p className="study-figure">
              <strong>+7.27 ms</strong> of GPU time, recorded in stereo at MSAA
              4× with 201 transparent draws
            </p>
            <div className="study-links">
              <Link className="text-link" to="/case-studies/xr-stress-lab">
                XR Performance Stress Lab
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="text-link" to="/lab/overdraw-stereo">
                The stereo experiment
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>

        <article className="study is-reversed">
          <Link
            to="/case-studies/update-strategies-scale"
            className="study-image"
            tabIndex={-1}
            aria-hidden="true"
          >
            <Picture
              src="/case-studies/update-strategies/D/D_ECSUpdate_10000_HighFire_HUD.png"
              sizes="(max-width: 860px) 92vw, 720px"
              alt=""
              loading="lazy"
              width="999"
              height="560"
            />
          </Link>
          <div className="study-copy">
            <h3>Same workload. Four ways to update it.</h3>
            <p>
              Ten thousand entities, identical behaviour. Per-object updates, a
              central manager, lifecycle control, and ECS/DOTS each pay a very
              different price for the same frame.
            </p>
            <FrameBudget
              rows={[
                { label: "Slowest", ms: 40 },
                { label: "ECS/DOTS", ms: 9.4 },
              ]}
            />
            <div className="study-links">
              <Link className="text-link" to="/case-studies/update-strategies-scale">
                Read the architecture study
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      </section>

      <DrawCallDemo />

      <section className="portfolio-container home-section" id="games">
        <div className="home-heading">
          <h2>
            Take a break. Break a castle.
          </h2>
          <p>
            Six of these run in your browser. The other three are on the App
            Store and Google Play.
          </p>
        </div>
        <GameWall />
        <Link to="/games" className="text-link">
          All games
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <section className="portfolio-container home-section scale" id="approach">
        <div className="scale-intro">
          <h2>
            Different scale. Same instinct.
          </h2>
          <p>
            A workflow that runs five million times a day and a frame that has
            16.7 milliseconds to finish have more in common than you’d think.
            Both punish guesswork.
          </p>
          <LiveExecutions perDay={5_000_000} />
        </div>
        <div className="scale-method">
          {engineeringMethod.map((item) => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        className="portfolio-container home-section"
        id="experience"
        aria-labelledby="experience-title"
      >
        <div className="home-heading">
          <h2 id="experience-title">
            {`${yearsShippingGames} years shipping games.`}{" "}
            {`${yearsInProduction} years at Zoho.`}
          </h2>
        </div>
        <div className="experience-list">
          {[...hiringProfile.experience].reverse().map((item) => (
            <article className="experience-record" key={item.organization}>
              <div className="experience-meta">
                <strong>{item.organization}</strong>
                <span>{item.period}</span>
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
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <Collapse />

      <section className="portfolio-container home-section" id="hiring">
        <div className="home-heading">
          <h2>
            Hiring for one of these?
          </h2>
        </div>
        <ul className="role-list">
          {hiringProfile.focusRoles.map((role) => (
            <li key={role.title}>
              <Link to={role.href}>
                <h3>{role.title}</h3>
                <p>{role.description}</p>
                <ArrowUpRight size={28} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="portfolio-container home-section" id="explore">
        <SectionHeading title="Pick a door." />
        <CategoryEntrances />
      </section>

      <NameWall />

      <div className="portfolio-container">
        <ContactPanel />
      </div>
    </div>
  );
}
