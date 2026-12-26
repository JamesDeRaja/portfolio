/**
 * Makes smaller copies of the pictures in src/data and on the homepage: `npm run small-pictures`.
 * Browsers then pick the one that fits (see components/Picture.tsx). Run it after adding a picture.
 * It needs a Mac with cwebp: `brew install webp`.
 */
import { execFile } from "node:child_process";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = fileURLToPath(new URL("..", import.meta.url));
const folder = "/images/small";
const widths = [240, 720, 1200];
const sources = ["src/data/portfolio.ts", "src/data/collectionBanners.ts", "src/pages/HomePage.tsx"];

const text = (await Promise.all(sources.map((file) => readFile(path.join(root, file), "utf8")))).join("\n");
const pictures = [...new Set(text.match(/\/(?:images|case-studies)\/[^"'?`]+\.(?:png|jpe?g|webp)/g))].sort();

/** Width of a picture, asked of the Mac's own image tool. */
const widthOf = async (file) => {
  const { stdout } = await run("sips", ["-g", "pixelWidth", file]);
  return Number(/pixelWidth: (\d+)/.exec(stdout)?.[1]);
};

const output = path.join(root, "public", folder);
await mkdir(output, { recursive: true });
const made = {};
const kept = new Set();
for (const picture of pictures) {
  const file = path.join(root, "public", picture);
  const bytes = await stat(file).then((info) => info.size, () => 0);
  const full = bytes && (await widthOf(file));
  if (!full) continue;
  const small = [];
  let lightest = bytes;
  for (const width of widths.filter((width) => width < full).reverse()) {
    const name = `${picture.split("/").slice(2).join("-").replace(/\.\w+$/, "")}-${width}.webp`;
    await run("cwebp", ["-quiet", "-q", "80", "-m", "6", "-sharp_yuv", "-resize", String(width), "0", file, "-o", path.join(output, name)]);
    const size = (await stat(path.join(output, name))).size;
    // A copy that is no lighter than the next one up is of no use.
    if (size > lightest * 0.85) {
      await rm(path.join(output, name));
      continue;
    }
    lightest = size;
    kept.add(name);
    small.unshift(width);
  }
  if (small.length) made[picture] = { full, small };
}
for (const name of await readdir(output)) if (!kept.has(name)) await rm(path.join(output, name));
await writeFile(
  path.join(root, "src/data/smallPictures.ts"),
  `// Written by scripts/generate-small-pictures.mjs. Run \`npm run small-pictures\` instead of editing.
/** Width of each picture, and the widths there are smaller copies in. */
export const smallPictures: Record<string, { full: number; small: number[] }> = ${JSON.stringify(made, null, 2)};
`,
);
console.log(`${kept.size} copies of ${Object.keys(made).length} pictures.`);
