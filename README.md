# James De Raja — Portfolio Across Disciplines

A personal portfolio spanning enterprise engineering at Zoho, published games, performance research, AI and side projects, and college achievements.

The homepage links to five dedicated areas: Games, Game Labs, Zoho & Systems, AI & Side Projects, and College. Existing technical case studies and experiment URLs remain available.

---

## Focus Areas

- Frame timing discipline (11ms / 16ms budgets)
- CPU vs GPU bottleneck isolation
- Rendering cost control (overdraw, MSAA, transparency)
- Submission overhead (instancing vs batching)
- Frame pacing stability under stress
- Reproducible measurement workflows

---

## XR Performance Stress Lab

A controlled benchmarking lab built in Unity to quantify rendering and frame stability under deterministic workloads.

### Goals

- Measure baseline vs stress deltas
- Classify bottlenecks (CPU-bound vs GPU-bound)
- Document mitigation strategies
- Produce reproducible profiling artifacts

### Experiments

- Baseline deterministic scene
- Overdraw stress (stacked transparency)
- MSAA bandwidth impact (0x / 2x / 4x)
- Instancing vs non-instancing (submission overhead)
- CPU stress simulation
- Frame pacing variance under load

Each experiment includes:

- Measurement plan (CPU ms, GPU ms, draw calls, variance)
- Hypothesis
- Bottleneck classification
- Mitigation notes
- Profiler / Frame Debugger evidence

---

## Tooling

- Unity Profiler
- Frame Debugger
- URP
- OpenXR
- RenderDoc (optional capture)
- Custom runtime overlay (frame metrics HUD)

---

## Philosophy

Performance engineering is not about maximizing FPS.

It is about:

- Protecting frame budgets
- Reducing variance
- Ensuring stability under load
- Building repeatable diagnostics

This repository reflects that mindset.

---

## Deployment

Built with:

- Vite
- React
- TypeScript
- TailwindCSS
- Deployed via Vercel

---

## Contact

Email: jamesderaja@gmail.com  
LinkedIn: https://www.linkedin.com/in/james-de-raja  
Portfolio: https://james.alphaden.club

Open to senior-level real-time systems and rendering roles focused on measurable performance outcomes.

## Portfolio content

The homepage and category pages share the typed catalog in `src/data/portfolio.ts`.

- Add a project to `portfolioProjects` with a unique slug, summary, category memberships, and tags. Its card appears in every listed category and its detail page is available at `/projects/<slug>`.
- Use `detailPath` only for an existing canonical study/lab URL. The generic project URL redirects to that page.
- Set `featured` for homepage selected work and `current` for the workbench. `detailsPending` displays an honest “Details coming soon” entry without inventing a development stage.
- Add a category to `categories` to create its route, navigation, homepage entrance, and shared category page. Choose an existing accent and icon, and supply its copy, metrics, and story sections.
- Optional status values: `In development`, `Prototype`, `Released`, `Archived`. Omit status when it is unknown.
- Optional media requires a local asset path and descriptive alt text. Add public source/store/demo links to `links`.
- All existing study, lab, raw-data, and resume URLs are retained. Keep benchmark conditions and evidence on their original detail pages.

Run `npm run typecheck` and `npm run build` before delivery. The build regenerates `public/sitemap.xml` from the catalog and explicit routes and validates category memberships and unique slugs. No CMS or database is needed.

### Hiring profile and software-engineering resume

`src/data/hiring.ts` supplies the homepage role positioning, production impact, experience, and resume content. Only publish confirmed location and work-arrangement information. Do not infer US work authorization, visa sponsorship, or a US-equivalent staff level from the Zoho title.

The primary resume is a selectable-text, one-page US Letter PDF at `public/resume/JamesDeRaja_Resume_Software-Engineering.pdf`. Existing resume URLs are preserved. To regenerate after updating the profile, run `node scripts/generate-hiring-resume.mjs` with Python packages `reportlab` and `pypdf` available; optionally set `PORTFOLIO_PYTHON` to a Python executable. The script creates an intermediate under ignored `output/pdf/`, checks the page count and key content, and copies the deployable file to `public/resume/`. Render and visually inspect the PDF after regeneration.
