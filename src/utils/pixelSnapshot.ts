/** Reads an element off the page as a coarse grid of coloured pixels, ready to be flown into place. */
export interface Pixels {
  count: number;
  /** Side of one pixel, in CSS pixels. */
  size: number;
  width: number;
  height: number;
  /** Two numbers a pixel: its centre, from the element's top left. */
  places: Float32Array;
  /** Four numbers a pixel: red, green, blue, and how much of the cell is covered. */
  colors: Uint8Array;
  /** Index of the first pixel of each row, with the total at the end. */
  rows: Uint32Array;
}

/** Side of a cell in CSS pixels: finer for text on its own than for pictures. */
const TEXT_CELL = 3;
const PICTURE_CELL = 4;
/** Very large elements are cut a little coarser to stay under this many cells. */
const MOST = 32_000;
/** Cells with less ink than this are left out. */
const FAINTEST = 14;
const IMAGE_WAIT_MS = 1500;

/** Pictures of scenes that draw themselves, for elements marked `data-pinned`. */
const drawings = new WeakMap<HTMLElement, HTMLCanvasElement>();

/** Hands over what a scene looks like before it starts, and has it read again. */
export function setDrawing(element: HTMLElement, picture: HTMLCanvasElement) {
  const small = document.createElement("canvas");
  small.width = Math.ceil(element.clientWidth / 2);
  small.height = Math.ceil(element.clientHeight / 2);
  const context = small.getContext("2d");
  if (!context) return;
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, 0, 0, small.width, small.height);
  drawings.set(element, small);
  element.dispatchEvent(new Event("load"));
}

const seeThrough = (color: string) => color === "transparent" || /[,/]\s*0\)$/.test(color);

const loaded = (image: HTMLImageElement) =>
  image.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        const done = () => resolve();
        image.addEventListener("load", done, { once: true });
        image.addEventListener("error", done, { once: true });
        window.setTimeout(done, IMAGE_WAIT_MS);
      });

/** Shrinks pictures away from the main thread, so scrolling never waits for them. */
async function shrink(image: HTMLImageElement, cell: number) {
  await loaded(image);
  if (!image.naturalWidth) return null;
  const box = image.getBoundingClientRect();
  const scale = Math.min(1, (Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight) * 2) / cell);
  try {
    return await createImageBitmap(image, {
      resizeWidth: Math.max(1, Math.round(image.naturalWidth * scale)),
      resizeHeight: Math.max(1, Math.round(image.naturalHeight * scale)),
      resizeQuality: "medium",
    });
  } catch {
    return image;
  }
}

function paintWords(context: CanvasRenderingContext2D, node: Text, origin: DOMRect) {
  const parent = node.parentElement;
  if (!parent) return;
  const style = getComputedStyle(parent);
  if (style.visibility === "hidden") return;
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.fillStyle = style.color;
  if ("fontStretch" in context) {
    const stretch = parseFloat(style.fontStretch);
    context.fontStretch = stretch > 118 ? "expanded" : stretch > 106 ? "semi-expanded" : "normal";
  }
  const range = document.createRange();
  for (const match of node.data.matchAll(/\S+/g)) {
    range.setStart(node, match.index);
    range.setEnd(node, match.index + match[0].length);
    const box = range.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) continue;
    const word = style.textTransform === "uppercase" ? match[0].toUpperCase() : match[0];
    const metrics = context.measureText(word);
    const ascent = metrics.fontBoundingBoxAscent;
    const baseline = box.top + (box.height * ascent) / (ascent + metrics.fontBoundingBoxDescent);
    // Squeezed to the width it has on the page, which covers letter spacing too.
    context.save();
    context.translate(box.left - origin.left, baseline - origin.top);
    context.scale(box.width / metrics.width, 1);
    context.fillText(word, 0, 0);
    context.restore();
  }
}

function paintBox(context: CanvasRenderingContext2D, element: Element, origin: DOMRect) {
  const style = getComputedStyle(element);
  const box = element.getBoundingClientRect();
  const [x, y] = [box.left - origin.left, box.top - origin.top];
  if (!seeThrough(style.backgroundColor)) {
    context.fillStyle = style.backgroundColor;
    context.fillRect(x, y, box.width, box.height);
  }
  const stops = style.backgroundImage.startsWith("linear-gradient(90deg") ? style.backgroundImage.match(/rgba?\([^)]+\)/g) : null;
  if (stops && stops.length > 1) {
    const size = style.backgroundSize.split(" ")[0];
    const length = size.endsWith("%") ? (box.width * parseFloat(size)) / 100 : box.width;
    const fill = context.createLinearGradient(x, 0, x + length, 0);
    stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
    const cutOff = /^inset\(0(?:px)? ([\d.]+)%/.exec(style.clipPath);
    context.fillStyle = fill;
    context.fillRect(x, y, box.width * (1 - (cutOff ? parseFloat(cutOff[1]) : 0) / 100), box.height);
  }
  const edges = [
    [style.borderTopWidth, style.borderTopStyle, style.borderTopColor, x, y, box.width, 0],
    [style.borderBottomWidth, style.borderBottomStyle, style.borderBottomColor, x, y + box.height, box.width, 0],
    [style.borderLeftWidth, style.borderLeftStyle, style.borderLeftColor, x, y, 0, box.height],
    [style.borderRightWidth, style.borderRightStyle, style.borderRightColor, x + box.width, y, 0, box.height],
  ] as const;
  for (const [thick, line, color, left, top, width, height] of edges) {
    const size = parseFloat(thick);
    if (!size || line === "none" || seeThrough(color)) continue;
    context.fillStyle = color;
    context.fillRect(left - size / 2, top - size / 2, width + size, height + size);
  }
}

function paintPicture(
  context: CanvasRenderingContext2D, image: HTMLImageElement, source: ImageBitmap | HTMLImageElement, origin: DOMRect,
) {
  const box = image.getBoundingClientRect();
  const fit = getComputedStyle(image).objectFit;
  // An image element's own width is the size it is shown at, not the size of the picture.
  const [width, height] = source instanceof HTMLImageElement ? [source.naturalWidth, source.naturalHeight] : [source.width, source.height];
  const scale = fit === "contain" ? Math.min(box.width / width, box.height / height) : Math.max(box.width / width, box.height / height);
  const across = fit === "cover" || fit === "contain" ? width * scale : box.width;
  const down = fit === "cover" || fit === "contain" ? height * scale : box.height;
  const [x, y] = [box.left - origin.left, box.top - origin.top];
  context.save();
  context.beginPath();
  context.rect(x, y, box.width, box.height);
  context.clip();
  context.drawImage(source, x + (box.width - across) / 2, y + (box.height - down) / 2, across, down);
  context.restore();
}

/** What is on the screen right now, as a grid of coloured cells; see-through where the page is bare. */
export interface Shot {
  size: number;
  columns: number;
  rows: number;
  data: Uint8ClampedArray;
}

/** The big lettering of the opening, stretched to the box it fills. */
function paintLettering(context: CanvasRenderingContext2D, text: SVGTextElement) {
  const box = text.getBoundingClientRect();
  const style = getComputedStyle(text);
  if (style.visibility === "hidden") return;
  context.font = `900 100px ${style.fontFamily}`;
  context.fillStyle = style.fill;
  const metrics = context.measureText(text.textContent ?? "");
  const tall = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
  if (!metrics.width || !tall) return;
  context.save();
  context.translate(box.left, box.bottom - box.height * 0.12);
  context.scale(box.width / metrics.width, (box.height * 0.76) / tall);
  context.fillText(text.textContent ?? "", 0, 0);
  context.restore();
}

/** Reads the visible part of the page, or one area of it, in one go. Pictures that have not arrived are left out. */
export function readScreen(
  roots: Iterable<Element>, size: number, screen = new DOMRect(0, 0, window.innerWidth, window.innerHeight),
): Shot | null {
  // Everything below is painted where it is on the screen.
  const corner = new DOMRect();
  const [columns, rows] = [Math.ceil(screen.width / size), Math.ceil(screen.height / size)];
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.scale(1 / size, 1 / size);
  context.translate(-screen.left, -screen.top);

  const visit = (node: Node) => {
    if (node instanceof Text) {
      if (node.data.trim()) paintWords(context, node, corner);
      return;
    }
    if (node instanceof SVGElement) {
      if (node instanceof SVGTextElement) paintLettering(context, node);
      else if (node.closest(".opening-type")) node.childNodes.forEach(visit);
      return;
    }
    if (!(node instanceof HTMLElement) || node.hidden || node.classList.contains("sr-only")) return;
    const box = node.getBoundingClientRect();
    if (box.height && (box.bottom < screen.top || box.top > screen.bottom || box.right < screen.left || box.left > screen.right)) return;
    const style = getComputedStyle(node);
    const opacity = parseFloat(style.opacity);
    if (opacity < 0.1 || style.display === "none") return;
    context.save();
    context.globalAlpha *= opacity;
    if (box.height && style.overflow !== "visible") {
      context.beginPath();
      context.rect(box.left, box.top, box.width, box.height);
      context.clip();
    }
    if (node.classList.contains("is-forming")) {
      context.beginPath();
      context.rect(box.left, box.top, box.width, Math.max(0, parseFloat(node.style.getPropertyValue("--edge"))));
      context.clip();
    }
    paintBox(context, node, corner);
    if (node instanceof HTMLImageElement) {
      if (node.complete && node.naturalWidth) paintPicture(context, node, node, corner);
    } else if (node instanceof HTMLCanvasElement) {
      // A live scene only has its picture in hand right after drawing it.
      node.dispatchEvent(new Event("redraw"));
      if (node.width > 1 && node.height > 1) context.drawImage(node, box.left, box.top, box.width, box.height);
    } else node.childNodes.forEach(visit);
    context.restore();
  };
  for (const root of roots) visit(root);
  return { size, columns, rows, data: context.getImageData(0, 0, columns, rows).data };
}

export async function photograph(element: HTMLElement): Promise<Pixels | null> {
  const first = element.getBoundingClientRect();
  if (first.width < 8 || first.height < 8) return null;
  const pinned = "pinned" in element.dataset;
  const drawing = drawings.get(element);
  if (pinned && !drawing) return null;
  const images = drawing ? [] : [...(element instanceof HTMLImageElement ? [element] : []), ...element.querySelectorAll("img")];
  const size = Math.max(images.length || pinned ? PICTURE_CELL : TEXT_CELL, Math.sqrt((first.width * first.height) / MOST));
  const sources = new Map(
    await Promise.all(images.map(async (image) => [image, await shrink(image, size)] as const)),
  );

  const origin = element.getBoundingClientRect();
  const columns = Math.ceil(origin.width / size);
  const rows = Math.ceil(origin.height / size);
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.scale(1 / size, 1 / size);

  const walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node instanceof Element && (node.classList.contains("sr-only") || node instanceof SVGElement)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  if (drawing) {
    context.imageSmoothingQuality = "high";
    context.drawImage(drawing, 0, 0, origin.width, origin.height);
  }
  for (let node: Node | null = drawing ? null : walker.currentNode; node; node = walker.nextNode()) {
    if (node instanceof Text) paintWords(context, node, origin);
    else if (node instanceof Element) paintBox(context, node, origin);
    if (node instanceof HTMLImageElement) {
      const source = sources.get(node);
      if (source) paintPicture(context, node, source, origin);
      if (source instanceof ImageBitmap) source.close();
    }
  }

  const { data } = context.getImageData(0, 0, columns, rows);
  const places: number[] = [];
  const colors: number[] = [];
  const starts = new Uint32Array(rows + 1);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const at = (row * columns + column) * 4;
      if (data[at + 3] < FAINTEST) continue;
      places.push((column + 0.5) * size, (row + 0.5) * size);
      colors.push(data[at], data[at + 1], data[at + 2], data[at + 3]);
    }
    starts[row + 1] = places.length / 2;
  }
  if (!places.length) return null;
  return {
    count: places.length / 2,
    size,
    width: origin.width,
    height: origin.height,
    places: new Float32Array(places),
    colors: new Uint8Array(colors),
    rows: starts,
  };
}
