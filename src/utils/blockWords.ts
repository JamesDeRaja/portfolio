import { typefacesReady } from "./fonts";
import { nameShape, SHAPE_COLUMNS, SHAPE_ROWS } from "./nameShape";

/** Turns words into the list of grid cells that spell them, letter by letter. */
const SAMPLES = 4;
const FONT = '900 100px Archivo, "Arial Black", Arial, sans-serif';
/** How far letters may be squashed or stretched to fill the space. */
const SQUASH = 0.72;
const STRETCH = 2.3;
/** Extra space between letters, so neighbours never fuse into one lump. */
const TRACKING = 5;
/** How much of a cell a letter must cover to get a block. */
const COVER = 0.46;

/** Whole characters, so accents and joined scripts stay with their letters. */
const split = (text: string) =>
  typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter().segment(text), (part) => part.segment)
    : [...text];

export interface WordArea {
  columns: number;
  rows: number;
  /** Rows, from the top, that the words may use. */
  top: number;
  bottom: number;
}

export interface WordShape {
  /** Four numbers a block: column, row, letter, and height within the words (0 top, 1 bottom). */
  cells: number[];
  letters: number;
}

/** Sets every line to the full width, like a poster, then fits the stack to the height. */
function arrangeLines(ink: { width: number; height: number }[], { columns, rows, top, bottom }: WordArea) {
  const width = columns * (columns > rows ? 0.64 : 0.76);
  const gap = Math.max(2, Math.round((bottom - top) * 0.05));
  const heights = ink.map((line) => (line.height * width) / line.width);
  const total = heights.reduce((sum, height) => sum + height, 0);
  const vertical = Math.min((bottom - top - gap * (ink.length - 1)) / total, STRETCH);
  const horizontal = Math.min(1, vertical / SQUASH);
  const used = total * vertical + gap * (ink.length - 1);
  const first = top + (bottom - top - used) / 2;
  let y = first;
  const lines = heights.map((height) => {
    const line = { y, height: height * vertical };
    y += line.height + gap;
    return line;
  });
  return { left: (columns - width * horizontal) / 2, width: width * horizontal, gap, first, used, lines };
}

/** Words whose shape is stored with the site, so they never wait for the typeface. */
export const isName = (lines: string[]) => lines.join() === nameShape.map(({ text }) => text).join();

/** The name, spelled from its stored shape. */
export function spellName(area: WordArea): WordShape {
  const masks = nameShape.map(({ rows }) => {
    const mask = new Uint8Array(SHAPE_COLUMNS * SHAPE_ROWS);
    let at = 0;
    for (const entry of rows.split(",")) {
      const [times, runs] = entry.split("x");
      for (let n = 0; n < Number(times); n++)
        runs.split(" ").forEach((run, i) => mask.fill(i % 2, at, (at += Number(run))));
    }
    return mask;
  });
  const { left, width, lines, first, used } = arrangeLines(nameShape, area);
  const cells: number[] = [];
  for (let row = 0; row < area.rows; row++)
    for (let column = 0; column < area.columns; column++) {
      let sum = 0;
      for (let part = 0; part < SAMPLES * SAMPLES; part++) {
        const x = Math.floor(((column + ((part % SAMPLES) + 0.5) / SAMPLES - left) / width) * SHAPE_COLUMNS);
        const y = row + (Math.floor(part / SAMPLES) + 0.5) / SAMPLES;
        const line = lines.findIndex((one) => y >= one.y && y < one.y + one.height);
        if (line < 0 || x < 0 || x >= SHAPE_COLUMNS) continue;
        sum += masks[line][Math.floor(((y - lines[line].y) / lines[line].height) * SHAPE_ROWS) * SHAPE_COLUMNS + x];
      }
      if (sum / SAMPLES / SAMPLES < COVER) continue;
      const line = Math.max(0, lines.findIndex((one) => row < one.y + one.height));
      const before = nameShape.slice(0, line).reduce((count, { ends }) => count + ends.length, 0);
      const { ends } = nameShape[line];
      const letter = ends.findIndex((end) => (column + 0.5 - left) / width < end);
      cells.push(column, row, before + (letter < 0 ? ends.length - 1 : letter), Math.min(1, Math.max(0, (row - first) / used)));
    }
  return { cells, letters: nameShape.reduce((count, { ends }) => count + ends.length, 0) };
}

let latest: { key: string; shape: WordShape } | undefined;

/** Finds the cells that spell some words. The last answer is kept, since scenes ask again as they start. */
export function rasterizeWords(lines: string[], area: WordArea): WordShape {
  const key = JSON.stringify([lines, area, isName(lines) || typefacesReady()]);
  if (latest?.key !== key) latest = { key, shape: isName(lines) ? spellName(area) : drawWords(lines, area) };
  return latest.shape;
}

function drawWords(lines: string[], area: WordArea): WordShape {
  const { columns, rows } = area;
  const shape: WordShape = { cells: [], letters: 0 };
  const canvas = document.createElement("canvas");
  canvas.width = columns * SAMPLES;
  canvas.height = rows * SAMPLES;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return shape;
  context.font = FONT;
  context.fillStyle = "#fff";

  const set = lines.map((text) => {
    const box = context.measureText(text);
    return {
      text,
      box,
      width: box.actualBoundingBoxLeft + box.actualBoundingBoxRight + TRACKING * (split(text).length - 1),
      height: box.actualBoundingBoxAscent + box.actualBoundingBoxDescent,
    };
  });
  const placed = arrangeLines(set, area);
  const { gap, first, used } = placed;
  // Where each letter ends, so blocks can land one letter at a time.
  const ends: { until: number; right: number; letter: number }[] = [];
  set.forEach(({ text, box, width, height }, order) => {
    const line = placed.lines[order];
    const scaleX = placed.width / width;
    const scaleY = line.height / height;
    const left = placed.left + box.actualBoundingBoxLeft * scaleX;
    context.setTransform(
      scaleX * SAMPLES, 0, 0, scaleY * SAMPLES, left * SAMPLES, (line.y + box.actualBoundingBoxAscent * scaleY) * SAMPLES,
    );
    const until = line.y + line.height + gap / 2;
    const characters = split(text);
    characters.forEach((character, index) => {
      if (character === " ") return;
      const start = context.measureText(characters.slice(0, index).join("")).width + TRACKING * index;
      context.fillText(character, start, 0);
      const right = left + (start + context.measureText(character).width + TRACKING / 2) * scaleX;
      ends.push({ until, right, letter: shape.letters++ });
    });
  });

  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      let sum = 0;
      for (let sy = 0; sy < SAMPLES; sy++)
        for (let sx = 0; sx < SAMPLES; sx++)
          sum += data[((row * SAMPLES + sy) * canvas.width + column * SAMPLES + sx) * 4 + 3];
      if (sum / (255 * SAMPLES * SAMPLES) < COVER) continue;
      const line = ends.filter((end) => row < end.until);
      const { until } = line[0] ?? ends[ends.length - 1];
      const onLine = ends.filter((end) => end.until === until);
      const { letter } = onLine.find((end) => column + 0.5 < end.right) ?? onLine[onLine.length - 1];
      shape.cells.push(column, row, letter, Math.min(1, Math.max(0, (row - first) / used)));
    }
  return shape;
}
