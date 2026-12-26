import type { WordArea } from "./blockWords";

/**
 * Where the opening's wall and letters sit on the screen. The loading pixels use the same
 * sums as the real blocks, so one can take over from the other without anything moving.
 */
const WALL_BLOCKS = 10_000;
/** Blocks past each screen edge, so tilting never shows where the wall ends. */
const OVERSCAN = 1.16;
/** Space kept between the words and the text below them, in pixels. */
export const PANEL_GAP = 28;
/** The wall's own colour, whatever the theme. */
export const STAGE_PAPER = "#17101f";
/** Letter blocks reach this far out of the wall. */
export const REST_LENGTH = 4.4;

export interface WallLayout {
  area: WordArea;
  /** Half the visible width and height, in blocks. */
  half: [number, number];
  lens: number;
}

/** `bottom` is the share of the height free for words. */
export function layWall(aspect: number, bottom: number): WallLayout {
  const columns = Math.round(Math.sqrt(WALL_BLOCKS * aspect));
  const rows = Math.ceil(WALL_BLOCKS / columns);
  const visible = rows / OVERSCAN;
  const margin = (rows - visible) / 2;
  const half: [number, number] = [(visible / 2) * aspect, visible / 2];
  return {
    area: { columns, rows, top: Math.round(margin + visible * 0.075), bottom: Math.round(margin + visible * bottom) },
    half,
    lens: Math.max(...half) * 2.1,
  };
}

/** The wall sways a little; this is how far, at a moment in seconds. */
export const sway = (time: number): [number, number] => [Math.sin(time * 0.5) * 0.15, 0.14 + Math.cos(time * 0.38) * 0.05];

/** Returns a function giving the screen place and the size of one block, in pixels, at the very start. */
export function projector({ half, lens }: WallLayout, width: number, height: number) {
  const [turn, lean] = sway(0);
  const [cy, sy, cx, sx] = [Math.cos(turn), Math.sin(turn), Math.cos(lean), Math.sin(lean)];
  return (x: number, y: number, z: number): [number, number, number] => {
    const up = cx * y - sx * z;
    const near = sx * y + cx * z;
    const scale = lens / (lens - (cy * near - sy * x));
    return [
      (((cy * x + sy * near) * scale) / half[0] / 2 + 0.5) * width,
      (0.5 - (up * scale) / half[1] / 2) * height,
      (scale / half[0] / 2) * width,
    ];
  };
}
