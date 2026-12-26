/**
 * Draws the block pictures on the homepage's area cards: `npm run area-art`.
 * The models are in area-art/models.js and the lighting is in area-art/render.js.
 * It needs Google Chrome, which does the drawing.
 */
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const output = here("../public/images/areas");
const [width, height, samples] = [960, 780, 900];

const code = await Promise.all(["models.js", "render.js"].map((name) => readFile(here(`area-art/${name}`), "utf8")));
const page = `<!doctype html><meta charset="utf-8"><pre></pre><script>
${code.join("\n")}
const pictures = {};
try {
  for (const [name, build] of Object.entries(models)) {
    const large = draw(build(), ${width}, ${height}, ${samples});
    const small = Object.assign(document.createElement("canvas"), { width: ${width / 2}, height: ${height / 2} });
    const context = small.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(large, 0, 0, small.width, small.height);
    pictures[name + "-${width}"] = large.toDataURL("image/webp", 0.86);
    pictures[name + "-${width / 2}"] = small.toDataURL("image/webp", 0.88);
  }
} catch (error) { pictures.error = String(error); }
document.querySelector("pre").textContent = "BEGIN" + JSON.stringify(pictures) + "END";
</script>`;

const folder = await mkdtemp(path.join(tmpdir(), "area-art-"));
try {
  const file = path.join(folder, "page.html");
  await writeFile(file, page);
  const { stdout } = await promisify(execFile)(
    chrome,
    ["--headless=new", "--enable-gpu", ...(process.platform === "darwin" ? ["--use-angle=metal"] : []), "--no-first-run", `--user-data-dir=${path.join(folder, "profile")}`, "--dump-dom", pathToFileURL(file).href],
    { maxBuffer: 64 * 1024 * 1024, timeout: 180_000 },
  );
  const found = stdout.match(/<pre>BEGIN([\s\S]*)END<\/pre>/);
  if (!found) throw new Error("Chrome did not draw the pictures");
  const pictures = JSON.parse(found[1]);
  if (pictures.error) throw new Error(pictures.error);
  await mkdir(output, { recursive: true });
  for (const [name, url] of Object.entries(pictures)) {
    const data = Buffer.from(url.split(",")[1], "base64");
    await writeFile(path.join(output, `${name}.webp`), data);
    console.log(`${name}.webp, ${Math.round(data.length / 1024)} KB`);
  }
} finally {
  await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
