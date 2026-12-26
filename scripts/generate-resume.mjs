/**
 * Prints the resume PDF with Google Chrome, in the look of the site: `npm run resume`.
 * The words live in resume-content.mjs. The text in the PDF is real text, so applicant
 * tracking systems can read it; only the block lettering is a drawing.
 */
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resume } from "./resume-content.mjs";

const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const output = fileURLToPath(
  new URL("../public/resume/JamesDeRaja_Resume_Unity-Rendering-Performance.pdf", import.meta.url),
);

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** **Bold** inside a line of content. */
const rich = (text) => escape(text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const link = ({ label, href }) => `<a href="${escape(href)}">${escape(label)}</a>`;
const list = (items) => `<ul>${items.map((item) => `<li>${rich(item)}</li>`).join("")}</ul>`;

const jobs = resume.jobs
  .map(
    (job) => `<article class="job">
      <header><h3>${escape(job.title)}</h3><span>${escape(job.period)}</span></header>
      <p class="where">${escape(job.organization)}</p>
      ${list(job.points)}
    </article>`,
  )
  .join("");
const titles = resume.titles
  .map(
    (title) => `<article class="title">
      <h3>${link(title)}</h3><p class="where">${escape(title.kind)}</p>
      ${list(title.points)}
    </article>`,
  )
  .join("");
const studies = resume.studies
  .map((study) => `<article class="study"><h3>${link(study)}</h3><p>${rich(study.text)}</p></article>`)
  .join("");
const widest = Math.max(...resume.frame.rows.map((row) => row.ms));
const bars = resume.frame.rows
  .map(
    (row) => `<div class="bar"><span>${escape(row.label)}</span><div><i style="width:${(row.ms / widest) * 100}%;background-size:${(widest / row.ms) * 100}% 100%"></i></div><b>${row.ms} ms</b></div>`,
  )
  .join("");

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escape(resume.documentTitle)}</title>
<meta name="author" content="${escape(resume.name)}"><meta name="description" content="${escape(resume.role)}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=block">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { width: 210mm; font: 400 9.9pt/1.45 Archivo, Arial, sans-serif; color: #241a2e; background: #fff; }
  a { color: inherit; text-decoration: none; }
  ul { list-style: none; }
  li, p { text-wrap: pretty; }
  .page { position: relative; width: 210mm; height: 297mm; padding: 0 15mm; overflow: hidden; break-after: page; }
  .page:last-child { break-after: auto; }
  .top { margin: 0 -15mm; padding: 9mm 15mm 7.5mm; background: #17101f; color: #f6f0fa; }
  .blocks { display: block; width: 195mm; height: 29mm; margin-right: -15mm; overflow: visible; }
  .top h1 { margin-top: 5mm; font-size: 15pt; font-weight: 800; font-stretch: 116%; letter-spacing: -.02em; line-height: 1.1; }
  .role { color: #ffb938; font-size: 11pt; font-weight: 700; font-stretch: 108%; margin-top: 1mm; }
  .reach { display: flex; flex-wrap: wrap; gap: .8mm 5mm; margin-top: 3mm; color: #d5c9de; font-size: 8.8pt; }
  .reach + .reach { margin-top: 1mm; }
  .reach a { color: #f6f0fa; font-weight: 600; }
  .numbers { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; margin: 5.5mm 0 0; }
  .numbers dt { font-size: 8.4pt; color: #6b5d78; }
  .numbers dd { font-size: 20pt; font-weight: 850; font-stretch: 120%; letter-spacing: -.045em; line-height: 1.05; }
  .numbers div { display: flex; flex-direction: column-reverse; }
  .numbers div:nth-child(1) dd { color: #e06a00; } .numbers div:nth-child(2) dd { color: #e23a4e; }
  .numbers div:nth-child(3) dd { color: #c02c8c; } .numbers div:nth-child(4) dd { color: #7c3bd6; }
  .summary { margin-top: 5mm; font-size: 10.8pt; line-height: 1.45; font-weight: 500; }
  h2 { margin: 6mm 0 2.4mm; font-size: 13.5pt; font-weight: 850; font-stretch: 118%; letter-spacing: -.03em; line-height: 1.1; }
  h3 { font-size: 10.8pt; font-weight: 750; letter-spacing: -.01em; }
  .where { color: #6b5d78; font-size: 9.4pt; }
  /* Nothing here may be positioned: that would move its text to the end of the reading order. */
  li { padding-left: 4mm; margin-top: 1.1mm; background: linear-gradient(#ff7a1a, #ff7a1a) 0 1.6mm / 1.6mm 1.6mm no-repeat; }
  b { font-weight: 700; }
  .job { margin-bottom: 4mm; } .job header { display: flex; justify-content: space-between; align-items: baseline; }
  .job header span { font-weight: 700; font-size: 9.3pt; color: #c2410c; }
  .title { margin-bottom: 3.2mm; } .title h3 a, .study h3 a { text-decoration: underline; text-decoration-color: #ffb938; text-decoration-thickness: .5mm; text-underline-offset: .8mm; }
  .study { margin-bottom: 2.6mm; } .study p { margin-top: .6mm; }
  .frame { margin: 1mm 0 4mm; padding: 3.6mm 4.5mm; background: #f5f1f8; }
  .frame p { font-size: 8.9pt; color: #4b3d58; margin-bottom: 2mm; }
  .bar { display: grid; grid-template-columns: 34mm 1fr 16mm; gap: 3mm; align-items: center; font-size: 8.9pt; margin-top: 1.2mm; }
  .bar div { height: 4mm; } .bar i { display: block; height: 100%; background-image: linear-gradient(90deg,#4a5fd8,#1fb8e0 22%,#35d98a 38%,#b5dc2e 52%,#ffb020 70%,#e23a1e); }
  .skills { display: grid; grid-template-columns: 34mm 1fr; gap: 1.4mm 4mm; } .skills dt { font-weight: 700; }
  .foot { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; align-items: center; padding: 4.5mm 15mm; background: #17101f; color: #f6f0fa; font-size: 9.6pt; font-weight: 700; }
  .foot a { color: #ffb938; }
</style></head><body>
<section class="page">
  <div class="top">
    <svg class="blocks" aria-hidden="true"></svg>
    <h1>${escape(resume.name)}</h1>
    <p class="role">${escape(resume.role)}</p>
    <p class="reach">${link(resume.email)} <span>${escape(resume.location)}</span> <span>${escape(resume.open)}</span></p>
    <p class="reach">${resume.links.map(link).join(" ")}</p>
  </div>
  <dl class="numbers">${resume.numbers.map((item) => `<div><dt>${escape(item.label)}</dt><dd>${escape(item.value)}</dd></div>`).join("")}</dl>
  <p class="summary">${rich(resume.summary)}</p>
  <h2>Experience</h2>${jobs}
</section>
<section class="page second">
  <h2 style="margin-top:14mm">Shipped games</h2>${titles}
  <h2>Performance research</h2>
  <div class="frame"><p>${escape(resume.frame.caption)}</p>${bars}</div>${studies}
  <h2>Skills</h2><dl class="skills">${resume.skills.map((group) => `<dt>${escape(group.label)}</dt><dd>${escape(group.items)}</dd>`).join("")}</dl>
  <h2>Education</h2><p><b>${escape(resume.education.degree)}</b>, ${escape(resume.education.school)}</p><p>${escape(resume.education.more)}</p>
  <p class="foot"><span>${escape(resume.closing)}</span>${link(resume.site)}</p>
</section>
<script>
  // The name in fine pixels, lit from above, streaming away at the end, as on the site.
  async function drawName() {
    await document.fonts.load('900 100px Archivo');
    const cell = 0.36, wide = 195, tall = 29, sample = 5, deep = 5;
    const columns = Math.round(wide / cell), rows = Math.round(tall / cell);
    const canvas = Object.assign(document.createElement('canvas'), { width: columns * sample, height: rows * sample });
    const context = canvas.getContext('2d');
    context.font = '900 100px Archivo'; context.fontStretch = 'extra-condensed'; context.letterSpacing = '2px';
    const text = ${JSON.stringify(resume.blockName)}, box = context.measureText(text);
    // True proportions: one scale both ways.
    const scale = (164 / cell * sample) / (box.actualBoundingBoxRight + box.actualBoundingBoxLeft);
    const cap = (box.actualBoundingBoxAscent * scale) / sample, foot = rows - 9, head = foot - cap, end = 164 / cell;
    context.setTransform(scale, 0, 0, scale, box.actualBoundingBoxLeft * scale, foot * sample);
    context.fillText(text, 0, 0);
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let seed = 7; const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const along = (stops, t) => { const at = Math.min(.9999, Math.max(0, t)) * (stops.length - 1), i = Math.floor(at); return mix(stops[i], stops[i + 1], at - i); };
    const fire = [[255, 224, 102], [255, 185, 56], [255, 128, 32], [250, 84, 28]];
    const embers = [[255, 185, 56], [255, 122, 40], [255, 84, 112], [196, 92, 230], [118, 108, 255]];
    // One shape for each colour keeps the file small.
    const layers = [new Map(), new Map(), new Map(), new Map()];
    const add = (layer, color, shape) => { const key = color.map((v) => Math.round(Math.min(255, v) / 5) * 5).join(); layers[layer].set(key, (layers[layer].get(key) || '') + shape); };
    const n = (v) => +v.toFixed(2);
    const block = (x, y, w, h) => 'M' + n(x) + ' ' + n(y) + 'h' + n(w) + 'v' + n(h) + 'h' + n(-w) + 'z';
    const on = [], stray = [];
    for (let y = 0; y < rows; y++) { on.push(new Uint8Array(columns)); for (let x = 0; x < columns; x++) {
      let sum = 0;
      for (let j = 0; j < sample; j++) for (let i = 0; i < sample; i++) sum += data[((y * sample + j) * canvas.width + x * sample + i) * 4 + 3];
      if (sum / (255 * sample * sample) < .5) continue;
      const loose = Math.max(0, (x / end - .7) / .3) ** 1.7;
      if (random() < loose * .62) stray.push([x, y, loose]); else on[y][x] = 1;
    } }
    const has = (x, y) => (on[y] && on[y][x]) || 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
      if (!has(x, y)) continue;
      const down = (y - head) / cap;
      // Where the next row carries on, reach into it a little so no hairline shows between them.
      if (has(x, y + 1) && !(has(x - 1, y) && has(x - 1, y + 1))) { let to = x; while (has(to, y) && has(to, y + 1)) to++; add(1, along(fire, down), block(x, y + .5, to - x, .8)); }
      if (!has(x - 1, y)) {
        let to = x; while (has(to, y)) to++;
        add(1, along(fire, down), block(x, y, to - x, 1));
        const back = mix([150, 44, 40], [74, 22, 48], down);
        add(0, back, 'M' + x + ' ' + y + 'h' + (to - x) + 'l' + deep + ' ' + deep + 'v1h' + (x - to) + 'l' + -deep + ' ' + -deep + 'z');
      }
      if (!has(x, y - 1)) add(3, [255, 244, 190], block(x, y, 1, 1));
      else if (!has(x, y + 1)) add(3, mix(along(fire, down), [160, 30, 20], .4), block(x, y, 1, 1));
      else if (random() < .42) { const lift = random(); add(2, mix(along(fire, down), lift > .45 ? [255, 240, 170] : [220, 60, 20], .1 + random() * .28), block(x + .08, y + .08, .84, .84)); }
    }
    for (const [x, y, loose] of stray) for (let copy = 0; copy < 1 + random() * 2.4; copy++) {
      const far = random() ** 1.6 * (.25 + loose), size = (.55 + random() * .75) * (1 - far * .3), turn = far * random() * 6;
      const cx = x + .5 + far * 118, cy = y + .5 + Math.sin(x * .021 + y * .035 + far * 3.4) * far * 20 - far * 13 + (random() - .5) * far * 26;
      const [c, s] = [Math.cos(turn) * size / 2, Math.sin(turn) * size / 2];
      add(3, along(embers, far * 1.05 + (random() - .5) * .14), 'M' + n(cx - c + s) + ' ' + n(cy - s - c) + 'L' + n(cx + c + s) + ' ' + n(cy + s - c) + 'L' + n(cx + c - s) + ' ' + n(cy + s + c) + 'L' + n(cx - c - s) + ' ' + n(cy - s + c) + 'z');
    }
    const svg = document.querySelector('.blocks');
    svg.setAttribute('viewBox', '0 0 ' + columns + ' ' + rows);
    svg.innerHTML = layers.map((layer) => [...layer].map(([color, shape]) => '<path fill="rgb(' + color + ')" d="' + shape + '"/>').join('')).join('');
  }
  window.ready = drawName().then(() => document.fonts.ready).then(() =>
    [...document.querySelectorAll('.page')].map((page) => Math.round(page.scrollHeight - page.clientHeight)));
</script></body></html>`;

const folder = await mkdtemp(path.join(tmpdir(), "resume-"));
const source = path.join(folder, "resume.html");
await writeFile(source, html);
const port = 9222 + Math.floor(Math.random() * 700);
const browser = spawn(
  chrome,
  ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${folder}/profile`, "--no-first-run", `file://${source}`],
  { stdio: "ignore" },
);
try {
  let page;
  for (let tries = 0; tries < 80 && !page; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    page = await fetch(`http://127.0.0.1:${port}/json`)
      .then((response) => response.json())
      .then((targets) => targets.find((target) => target.type === "page" && target.url.startsWith("file:")))
      .catch(() => undefined);
  }
  if (!page) throw new Error("Chrome did not start");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  let last = 0;
  const send = (method, params) =>
    new Promise((resolve, reject) => {
      const id = ++last;
      const listen = (event) => {
        const answer = JSON.parse(event.data);
        if (answer.id !== id) return;
        socket.removeEventListener("message", listen);
        if (answer.error) reject(new Error(answer.error.message));
        else resolve(answer.result);
      };
      socket.addEventListener("message", listen);
      socket.send(JSON.stringify({ id, method, params }));
    });
  const { result } = await send("Runtime.evaluate", {
    expression: "new Promise(r => { const t = setInterval(() => { if (window.ready) { clearInterval(t); r(window.ready); } }, 50); })",
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.value.some((over) => over > 0)) throw new Error(`A page overflows by ${result.value.join(" / ")} px`);
  const { data } = await send("Page.printToPDF", {
    printBackground: true,
    preferCSSPageSize: true,
    generateTaggedPDF: true,
    generateDocumentOutline: true,
  });
  await writeFile(output, Buffer.from(data, "base64"));
  console.log(`Wrote ${path.basename(output)}, ${Math.round((data.length * 0.75) / 1024)} KB`);
  socket.close();
} finally {
  browser.kill();
  await new Promise((resolve) => setTimeout(resolve, 400));
  await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
