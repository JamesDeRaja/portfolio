import { readFile, writeFile } from "node:fs/promises";
import ts from "typescript";

// Read the same typed catalog as the app, without introducing a second URL list.
const source = await readFile(
  new URL("../src/data/portfolio.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext },
});
const { categories, portfolioProjects, projectHref } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
const categorySlugs = new Set(categories.map((category) => category.slug));
if (categorySlugs.size !== categories.length)
  throw new Error("Duplicate category slug");
const slugs = new Set();
for (const project of portfolioProjects) {
  if (slugs.has(project.slug))
    throw new Error(`Duplicate project slug: ${project.slug}`);
  slugs.add(project.slug);
  if (
    !project.categories.length ||
    project.categories.some((slug) => !categorySlugs.has(slug))
  )
    throw new Error(`Invalid project categories: ${project.slug}`);
  if (
    project.categories.includes("projects") &&
    (project.categories.includes("games") || project.tags.includes("Browser game"))
  )
    throw new Error(`Game listed under Projects: ${project.slug}`);
}
const routes = await readFile(
  new URL("../src/routes.tsx", import.meta.url),
  "utf8",
);
const staticPaths = [...routes.matchAll(/path="(\/[^"*:]*?)"/g)].map(
  (match) => match[1],
);
const paths = new Set([
  ...staticPaths,
  ...categories.map((category) => `/${category.slug}`),
  ...portfolioProjects.map(projectHref),
]);
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const urls = [...paths]
  .map(
    (path) =>
      `  <url><loc>${escape(new URL(path, "https://jamesderaja.com").href)}</loc><changefreq>monthly</changefreq><priority>${path === "/" ? "1.0" : "0.7"}</priority></url>`,
  )
  .join("\n");
await writeFile(
  new URL("../public/sitemap.xml", import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
console.log(
  `Sitemap generated: ${paths.size} URLs. Catalog category memberships and slugs valid.`,
);
