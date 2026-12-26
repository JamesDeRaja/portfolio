import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

/**
 * Writes a finished HTML file for every URL in the sitemap, so search engines and
 * link previews get each page's own title, image and text without running JavaScript.
 * Run after `vite build`. Pass a directory to use something other than dist/.
 */
const root = fileURLToPath(new URL("..", import.meta.url));
const dist = path.resolve(root, process.argv[2] ?? "dist");
const serverDir = path.join(root, "node_modules/.cache/prerender");

await build({
  root,
  logLevel: "warn",
  build: { ssr: "src/entry-server.tsx", outDir: serverDir, emptyOutDir: true, copyPublicDir: false },
});
// The homepage carries its own loading scene, so it is on screen before anything is downloaded.
const { output } = await build({
  root,
  configFile: false,
  logLevel: "warn",
  build: { write: false, copyPublicDir: false, rollupOptions: { input: "src/loading/start.ts", output: { format: "iife" } } },
}).then((result) => (Array.isArray(result) ? result[0] : result));
const loading = output[0].code.trim();
if (output.length > 1 || loading.includes("</script")) throw new Error("src/loading/start.ts can't be put inside a page");

const { render } = await import(pathToFileURL(path.join(serverDir, "entry-server.js")).href);

/** Sets the loading scene going right after the opening, as early as the browser can. */
const withLoading = (html) => {
  const end = html.indexOf("</section>", html.indexOf('class="opening ')) + "</section>".length;
  if (!html.slice(0, end).includes("opening-pixels")) throw new Error("The homepage no longer has a place for the loading pixels");
  return `${html.slice(0, end)}<script>window.startLoadingPixels?window.startLoadingPixels():document.currentScript.remove()</script>${html.slice(end)}`;
};

const template = await readFile(path.join(dist, "index.html"), "utf8");
// The defaults in index.html are marked data-rh; each page brings its own.
const shell = template
  .replace(/\s*<title data-rh="true">[\s\S]*?<\/title>/, "")
  .replace(/\s*<(?:meta|link)\s+data-rh="true"[\s\S]*?\/>/g, "");
if (shell.includes('data-rh="true"') || !shell.includes('<div id="root"></div>'))
  throw new Error("index.html no longer matches what prerender.mjs expects");

// Pages with code of their own ask for it straight away, rather than after the shared code has run.
const manifestFile = path.join(dist, ".vite/manifest.json");
const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
const filesOf = (key, seen = new Set()) => {
  if (!manifest[key]) throw new Error(`${key} is not in the build`);
  if (!manifest[key].isEntry && !seen.has(key)) {
    seen.add(key);
    manifest[key].imports?.forEach((each) => filesOf(each, seen));
  }
  return [...seen].map((each) => manifest[each].file);
};
const early = (source) =>
  source ? filesOf(source).map((file) => `<link rel="modulepreload" crossorigin href="/${file}">\n    `).join("") : "";

const sitemapFile = path.join(dist, "sitemap.xml");
const sitemap = await readFile(sitemapFile, "utf8");
const entries = [...sitemap.matchAll(/^.*<loc>(.*?)<\/loc>.*$/gm)];
const titles = new Map();
const dropped = [];
for (const [line, loc] of entries) {
  const route = new URL(loc).pathname;
  const { html, head, source } = await render(route);
  const canonical = head.match(/rel="canonical" href="([^"]+)"/)?.[1];
  const title = head.match(/<title[^>]*>([^<]+)/)?.[1];
  if (!canonical || !title) throw new Error(`${route} rendered without a title or canonical URL`);
  // Only list pages that ask to be indexed under their own address.
  if (new URL(canonical).pathname !== route || head.includes("noindex")) dropped.push([route, line]);
  else if (!/<h1[\s>]/.test(html)) throw new Error(`${route} rendered without a heading`);
  else if (titles.has(title)) throw new Error(`${route} and ${titles.get(title)} share the title "${title}"`);
  else titles.set(title, route);
  const page = (route === "/" ? shell.replace(/(?=\s*<link rel="icon")/, () => `\n    <script>${loading}</script>`) : shell)
    .replace("</head>", () => `  ${early(source)}${head}\n  </head>`)
    .replace(
      '<div id="root"></div>',
      () =>
        `<div id="root" data-path="${route}">${route === "/" ? withLoading(html) : html}</div>\n` +
        // Unknown addresses are served the homepage file; don't flash it there.
        `    <script>(function(r){if((location.pathname.replace(/\\/+$/,"")||"/")!==r.dataset.path)r.replaceChildren()})(document.getElementById("root"))</script>`,
    );
  const file = path.join(dist, route, "index.html");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, page);
}
await writeFile(
  sitemapFile,
  dropped.reduce((xml, [, line]) => xml.replace(`${line}\n`, ""), sitemap),
);
await rm(serverDir, { recursive: true, force: true });
await rm(path.dirname(manifestFile), { recursive: true });
console.log(`Prerendered ${entries.length} pages. Left out of the sitemap: ${dropped.map(([route]) => route).join(", ") || "none"}.`);
