import type { WordArea, WordShape } from "./blockWords";
import { REST_LENGTH } from "./wallLayout";

/**
 * The letter blocks as real objects. Each has a position, a speed and a spin; words
 * are blown apart, gather again in the air, and slam into the wall letter by letter.
 * The wall behind them is a sheet that carries waves and catches the blocks' light.
 *
 * One unit is one wall block. The wall is at z = 0 and the viewer looks down -z.
 */
export type Exit = "burst" | "swirl" | "drop" | "implode" | "type";
export type Rgb = [number, number, number];

export interface PhysicsEvents {
  /** The words come apart, at a wall position. */
  burst: (x: number, y: number, power: number) => void;
  /** A letter hits the wall. `last` is the one that finishes the words. */
  land: (letter: number, last: boolean) => void;
}

const MAX_BLOCKS = 4600;
const MAX_SPARKS = 500;
const TOTAL = MAX_BLOCKS + MAX_SPARKS;
/** Numbers per block in the buffer sent to the graphics card. */
export const STRIDE = 16;
const FLYING_LENGTH = 0.96;
const LONGEST_STEP = 1 / 90;

const FREE = 0;
const HOME = 1;
const LOOSE = 2;
const GATHER = 3;
const SLAM = 4;
const HELD = 5;
const SPARK = 6;

export interface BlockPhysics {
  /** Position 3, heat, rotation 4, velocity 3, scale, colour 3, length. */
  instances: Float32Array;
  /** Colour of light falling on the wall, and how far each point is pushed out. */
  wall: Float32Array;
  wallSize: [number, number];
  setArea: (area: WordArea, reach: number, lens: number) => void;
  /** Puts blocks straight into place, without any movement. */
  place: (shape: WordShape, colors: [Rgb, Rgb]) => void;
  show: (shape: WordShape, colors: [Rgb, Rgb], exit: Exit, x: number, y: number, power: number) => void;
  hold: (x: number, y: number) => void;
  drop: () => void;
  /** One blow to the whole wall: the letters flare and a wave runs out from the middle. */
  thump: () => void;
  /** Moves a finger or cursor through the blocks. */
  brush: (x: number, y: number, dx: number, dy: number) => void;
  /** Advances time and returns how many blocks to draw. */
  step: (elapsed: number) => number;
}

export function createBlockPhysics(events: PhysicsEvents): BlockPhysics {
  const field = () => new Float32Array(TOTAL);
  const [px, py, pz, vx, vy, vz] = [field(), field(), field(), field(), field(), field()];
  const [qx, qy, qz, qw, wx, wy, wz] = [field(), field(), field(), field(), field(), field(), field()];
  const [hx, hy, heat, size, length, wait, lucky] = [field(), field(), field(), field(), field(), field(), field()];
  const [red, green, blue, toRed, toGreen, toBlue] = [field(), field(), field(), field(), field(), field()];
  const mode = new Uint8Array(TOTAL);
  const letterOf = new Uint8Array(TOTAL);
  const leaving = new Uint8Array(TOTAL);
  qw.fill(1);
  for (let i = 0; i < TOTAL; i++) lucky[i] = Math.random();

  const instances = new Float32Array(TOTAL * STRIDE);
  let area: WordArea = { columns: 2, rows: 2, top: 0, bottom: 2 };
  let gridX = 2;
  let gridY = 2;
  let wall = new Float32Array(16);
  let light = new Float32Array(12);
  let spare = new Float32Array(12);
  let height = new Float32Array(4);
  let speed = new Float32Array(4);
  let reach = 60;
  let lens = 120;
  let floor = -30;

  let exit: Exit = "burst";
  let clock = 100;
  let centerX = 0;
  let centerY = 0;
  let power = 1;
  let burstAt = -1;
  let gatherAt = 0;
  let slamAt = 0;
  let letters = 1;
  let landed = 0;
  let charge = -1;
  let gap = 0.075;
  let nextSpark = 0;

  const random = (spread: number) => (Math.random() - 0.5) * 2 * spread;
  const cellAt = (x: number, y: number) => {
    const column = Math.min(gridX - 1, Math.max(0, ((x / area.columns + 0.5) * gridX) | 0));
    const row = Math.min(gridY - 1, Math.max(0, ((0.5 - y / area.rows) * gridY) | 0));
    return row * gridX + column;
  };
  const spin = (i: number, amount: number) => {
    wx[i] = random(amount);
    wy[i] = random(amount);
    wz[i] = random(amount);
  };
  const paint = (i: number) => {
    red[i] = toRed[i];
    green[i] = toGreen[i];
    blue[i] = toBlue[i];
  };

  /** Gives every block a place in the new words, adding or dropping blocks to fit. */
  const assign = (shape: WordShape, [top, bottom]: [Rgb, Rgb]) => {
    const count = Math.min(MAX_BLOCKS, shape.cells.length / 4);
    const alive: number[] = [];
    for (let i = 0; i < MAX_BLOCKS; i++) if (mode[i] !== FREE && !leaving[i]) alive.push(i);
    // Blocks on their way out are the first to be called back.
    for (let i = 0; i < MAX_BLOCKS && alive.length < count; i++)
      if (leaving[i]) {
        leaving[i] = 0;
        alive.push(i);
      }
    const parents = alive.length;
    for (let i = 0; i < MAX_BLOCKS && alive.length < count; i++) {
      if (mode[i] !== FREE) continue;
      alive.push(i);
      mode[i] = HOME;
      heat[i] = 0;
      size[i] = 0;
      length[i] = FLYING_LENGTH;
      if (!parents) continue;
      // Split off a block that is already out there, so nothing appears from nowhere.
      const from = alive[(Math.random() * parents) | 0];
      for (const values of [px, py, pz, vx, vy, vz, qx, qy, qz, qw, red, green, blue, length]) values[i] = values[from];
      hx[i] = px[i];
      hy[i] = py[i];
      letterOf[i] = letterOf[from];
    }
    // Left goes roughly to left: paths cross enough to be lively, not enough to be mush.
    const noise = area.columns * 0.5;
    const order = alive.map((i) => ({ i, key: px[i] + random(noise) })).sort((a, b) => a.key - b.key);
    const cells = Array.from({ length: count }, (_, i) => ({
      i,
      key: shape.cells[i * 4] - area.columns / 2 + random(noise),
    })).sort((a, b) => a.key - b.key);
    const extra = order.length - count;
    for (let n = 0; n < extra; n++) leaving[order.splice((Math.random() * order.length) | 0, 1)[0].i] = 1;
    cells.forEach((cell, n) => {
      const { i } = order[n];
      const at = cell.i * 4;
      hx[i] = shape.cells[at] - (area.columns - 1) / 2;
      hy[i] = (area.rows - 1) / 2 - shape.cells[at + 1];
      letterOf[i] = shape.cells[at + 2];
      const down = shape.cells[at + 3];
      const vary = 0.86 + lucky[i] * 0.28;
      toRed[i] = (top[0] + (bottom[0] - top[0]) * down) * vary;
      toGreen[i] = (top[1] + (bottom[1] - top[1]) * down) * vary;
      toBlue[i] = (top[2] + (bottom[2] - top[2]) * down) * vary;
    });
    letters = Math.max(1, shape.letters);
  };

  const spark = (x: number, y: number, z: number, force: number, color: number) => {
    const i = MAX_BLOCKS + nextSpark;
    nextSpark = (nextSpark + 1) % MAX_SPARKS;
    const angle = Math.random() * Math.PI * 2;
    const fast = reach * force * (0.35 + Math.random());
    mode[i] = SPARK;
    [px[i], py[i], pz[i]] = [x, y, z];
    [vx[i], vy[i], vz[i]] = [Math.cos(angle) * fast, Math.sin(angle) * fast, fast * Math.random() * 0.8];
    [red[i], green[i], blue[i]] = [toRed[color], toGreen[color], toBlue[color]];
    size[i] = 0.25 + Math.random() * 0.35;
    length[i] = FLYING_LENGTH;
    heat[i] = 1;
    spin(i, 12);
  };

  const push = (x: number, y: number, radius: number, amount: number) => {
    const column = (x / area.columns + 0.5) * gridX;
    const row = (0.5 - y / area.rows) * gridY;
    const r = radius / 2;
    for (let gy = Math.max(0, Math.floor(row - r * 2)); gy < Math.min(gridY, row + r * 2); gy++)
      for (let gx = Math.max(0, Math.floor(column - r * 2)); gx < Math.min(gridX, column + r * 2); gx++)
        speed[gy * gridX + gx] += amount * Math.exp(-((gx - column) ** 2 + (gy - row) ** 2) / (r * r));
  };

  /** Everything still flying around the blast is thrown clear of it. */
  const blast = (i: number, strength: number) => {
    const dx = px[i] - centerX + random(4);
    const dy = py[i] - centerY + random(4);
    const distance = Math.hypot(dx, dy) + 0.01;
    const near = Math.exp(-distance / (reach * 0.4));
    const fast = reach * strength * (0.45 + near * 1.5) * (0.35 + lucky[i] * 0.9);
    vx[i] = (dx / distance) * fast + random(reach * 0.18);
    vy[i] = (dy / distance) * fast + random(reach * 0.18) + reach * 0.35;
    vz[i] = reach * strength * (0.35 + near * 1.2) * (0.25 + Math.random() * 1.1);
    spin(i, 9 + near * 14);
    heat[i] = 0.3 + near * 0.6;
  };

  const burst = (strength: number) => {
    push(centerX, centerY, reach * 0.16, -9 * strength);
    for (let n = 0; n < 170; n++) {
      const i = (Math.random() * MAX_BLOCKS) | 0;
      if (mode[i] !== FREE) spark(centerX + random(3), centerY + random(3), 5, 2.6 * strength, i);
    }
    events.burst(centerX, centerY, strength);
  };

  const gather = (startsIn: number) => {
    gatherAt = clock + startsIn;
    slamAt = gatherAt + 0.5;
    landed = 0;
  };

  /** One slice of time for every block. */
  const move = (dt: number) => {
    clock += dt;
    if (burstAt >= 0 && clock >= burstAt) {
      burstAt = -1;
      for (let i = 0; i < MAX_BLOCKS; i++) if (mode[i] === LOOSE) blast(i, power);
      burst(power);
    }
    if (charge >= 0) charge = Math.min(1, charge + dt * 1.1);
    const gravity = reach * 2.1;
    const near = lens * 0.7;
    const hover = lens * 0.16;
    // Closer things look bigger, so draw waiting words smaller to keep them on screen.
    const nearer = 1 - hover / lens;
    // While words rest, a glint of raised blocks runs across them.
    const glint = landed === letters ? ((clock - slamAt - letters * gap) % 2.7) * reach * 1.5 - reach * 2.2 : -1e4;
    let hits = 0;

    for (let i = 0; i < TOTAL; i++) {
      const state = mode[i];
      if (state === FREE) continue;
      if (state === SPARK) {
        heat[i] -= dt * (1.1 + lucky[i]);
        if (heat[i] <= 0) mode[i] = FREE;
        const drag = Math.exp(-dt * 2.4);
        vx[i] *= drag;
        vy[i] = vy[i] * drag - gravity * 0.5 * dt;
        vz[i] *= drag;
        px[i] += vx[i] * dt;
        py[i] += vy[i] * dt;
        pz[i] = Math.abs(pz[i] + vz[i] * dt);
        continue;
      }
      let upright = 0;
      let longer = FLYING_LENGTH;
      let grown = 1;

      if (state === HOME) {
        // Letters are jelly: a touch or a passing wave sets them wobbling.
        const behind = (hx[i] - hy[i] * 0.5 - glint) / (reach * 0.09);
        const crest = behind * behind < 6 ? Math.exp(-behind * behind) : 0;
        const lift = height[cellAt(hx[i], hy[i])] * 1.5 + crest * 2.6;
        if (crest * 0.65 > heat[i]) heat[i] = crest * 0.65;
        const k = 300 + lucky[i] * 90;
        const damp = Math.exp(-dt * 13);
        vx[i] = (vx[i] + (hx[i] - px[i]) * k * dt) * damp;
        vy[i] = (vy[i] + (hy[i] - py[i]) * k * dt) * damp;
        vz[i] = (vz[i] + (lift - pz[i]) * k * dt) * damp;
        upright = 420;
        longer = REST_LENGTH;
      } else if (state === LOOSE) {
        if (wait[i] > clock) {
          // Not reached yet by the blast, so still part of the old words.
          longer = REST_LENGTH;
        } else {
          if (wait[i] !== 0) {
            wait[i] = 0;
            if (exit === "burst") blast(i, power);
            else if (exit === "drop") {
              vz[i] = reach * (0.25 + lucky[i] * 0.55);
              vy[i] = reach * 0.45 * Math.random();
              vx[i] = random(reach * 0.25);
              spin(i, 9);
            } else spin(i, 6);
          }
          const dx = centerX - px[i];
          const dy = centerY - py[i];
          if (exit === "burst" || exit === "drop" || burstAt < 0 && exit === "implode") {
            const drag = Math.exp(-dt * (exit === "drop" ? 0.4 : 1.5));
            vx[i] *= drag;
            vy[i] = vy[i] * drag - gravity * (exit === "drop" ? 1.7 : 0.75) * dt;
            vz[i] *= drag;
          } else {
            // Swirl round the middle; for an implosion, spiral all the way in.
            const inwards = exit === "implode" ? 95 : 26;
            const around = exit === "implode" ? 60 : 44;
            const drag = Math.exp(-dt * (exit === "implode" ? 7 : 3.2));
            const high = exit === "implode" ? 12 : lens * (0.08 + lucky[i] * 0.42);
            vx[i] = (vx[i] + (dx * inwards - dy * around) * dt) * drag;
            vy[i] = (vy[i] + (dy * inwards + dx * around) * dt) * drag;
            vz[i] = (vz[i] + (high - pz[i]) * 40 * dt) * drag;
            heat[i] = Math.max(heat[i], exit === "implode" ? 0.5 : 0.18);
          }
          if (py[i] < floor && vy[i] < 0) {
            py[i] = floor;
            vy[i] *= -0.42 - lucky[i] * 0.2;
            vx[i] *= 0.7;
            wx[i] *= 0.6;
          }
          if (!leaving[i] && clock > gatherAt + letterOf[i] * 0.03 + lucky[i] * 0.12) mode[i] = GATHER;
        }
      } else if (state === GATHER) {
        const pull = Math.min(1, Math.max(0, (clock - gatherAt) * 2.6));
        const k = 70 + 330 * pull * pull;
        const damp = Math.exp(-dt * (7 + 24 * pull));
        const dx = hx[i] * nearer - px[i];
        const dy = hy[i] * nearer - py[i];
        const curl = 26 * (1 - pull);
        vx[i] = (vx[i] + (dx * k - dy * curl) * dt) * damp;
        vy[i] = (vy[i] + (dy * k + dx * curl) * dt) * damp;
        vz[i] = (vz[i] + (hover - pz[i]) * k * dt) * damp;
        upright = 60 + 320 * pull;
        if (clock > slamAt + letterOf[i] * gap) {
          mode[i] = SLAM;
          // A small wind-up before the hit.
          vz[i] = reach * 0.55;
        }
      } else if (state === SLAM) {
        const damp = Math.exp(-dt * 34);
        vx[i] = (vx[i] + (hx[i] - px[i]) * 700 * dt) * damp;
        vy[i] = (vy[i] + (hy[i] - py[i]) * 700 * dt) * damp;
        vz[i] -= reach * 30 * dt;
        upright = 520;
        longer = 2.4;
      } else if (state === HELD) {
        const angle = clock * (5 + lucky[i] * 5) + lucky[i] * 40;
        const radius = reach * (0.05 + 0.2 * lucky[i]) * (1.15 - charge * 0.6);
        const damp = Math.exp(-dt * 9);
        const k = 150;
        vx[i] = (vx[i] + (centerX + Math.cos(angle) * radius - px[i]) * k * dt) * damp;
        vy[i] = (vy[i] + (centerY + Math.sin(angle) * radius - py[i]) * k * dt) * damp;
        vz[i] = (vz[i] + (lens * 0.16 + Math.sin(angle * 1.7) * radius * 0.7 - pz[i]) * k * dt) * damp;
        heat[i] = Math.max(heat[i], charge * (0.25 + lucky[i] * 0.55));
      }

      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;
      pz[i] += vz[i] * dt;

      if (state === SLAM && pz[i] <= 0) {
        pz[i] = 0;
        vz[i] = -vz[i] * 0.16;
        mode[i] = HOME;
        heat[i] = 1;
        length[i] = 2;
        speed[cellAt(px[i], py[i])] -= 0.85;
        if (letterOf[i] >= landed) hits = Math.max(hits, letterOf[i] + 1);
        if (Math.random() < 0.09) spark(px[i], py[i], 2, 0.9, i);
      } else if (pz[i] < 0 && state !== HOME) {
        pz[i] = 0;
        if (vz[i] < -reach * 0.3) speed[cellAt(px[i], py[i])] -= 0.5;
        vz[i] *= -0.5;
      } else if (pz[i] > near) {
        pz[i] = near;
        vz[i] = -Math.abs(vz[i]) * 0.4;
      }

      // Spin, with a spring back to upright once the block has somewhere to be.
      if (upright) {
        const side = qw[i] < 0 ? -2 : 2;
        const slow = Math.exp(-dt * Math.sqrt(upright) * 1.3);
        wx[i] = (wx[i] - qx[i] * side * upright * dt) * slow;
        wy[i] = (wy[i] - qy[i] * side * upright * dt) * slow;
        wz[i] = (wz[i] - qz[i] * side * upright * dt) * slow;
      }
      const half = dt * 0.5;
      const [x, y, z, w] = [qx[i], qy[i], qz[i], qw[i]];
      const nx = x + half * (wx[i] * w + wy[i] * z - wz[i] * y);
      const ny = y + half * (wy[i] * w + wz[i] * x - wx[i] * z);
      const nz = z + half * (wz[i] * w + wx[i] * y - wy[i] * x);
      const nw = w - half * (wx[i] * x + wy[i] * y + wz[i] * z);
      const unit = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw);
      qx[i] = nx * unit;
      qy[i] = ny * unit;
      qz[i] = nz * unit;
      qw[i] = nw * unit;

      if (leaving[i]) grown = clock > gatherAt ? 0 : 1;
      const quick = 1 - Math.exp(-dt * 11);
      size[i] += (grown - size[i]) * quick;
      length[i] += (longer - length[i]) * (longer < length[i] ? 1 - Math.exp(-dt * 45) : quick);
      heat[i] *= Math.exp(-dt * (mode[i] === HOME ? 3.4 : 1.5));
      // Each block swaps to its new colour at its own moment, so the air fills with both.
      if (state !== HELD && (state !== LOOSE || clock > gatherAt - 0.5 + lucky[i] * 0.7)) {
        const mix = 1 - Math.exp(-dt * 16);
        red[i] += (toRed[i] - red[i]) * mix;
        green[i] += (toGreen[i] - green[i]) * mix;
        blue[i] += (toBlue[i] - blue[i]) * mix;
      }
      if (leaving[i] && size[i] < 0.03) {
        mode[i] = FREE;
        leaving[i] = 0;
      }
    }
    while (landed < hits) {
      events.land(landed, landed === letters - 1);
      landed++;
    }
    ripple();
  };

  /** Waves in the wall, on a grid half as fine as the blocks. */
  const ripple = () => {
    for (let y = 0; y < gridY; y++)
      for (let x = 0; x < gridX; x++) {
        const at = y * gridX + x;
        const here = height[at];
        const around =
          height[x ? at - 1 : at] +
          height[x < gridX - 1 ? at + 1 : at] +
          height[y ? at - gridX : at] +
          height[y < gridY - 1 ? at + gridX : at];
        speed[at] = (speed[at] + (around - here * 4) * 0.2 - here * 0.004) * 0.965;
      }
    for (let at = 0; at < height.length; at++) {
      height[at] += speed[at] * 0.2;
      if (height[at] > 2.6) height[at] = 2.6;
      else if (height[at] < -2.6) height[at] = -2.6;
    }
  };

  const shine = () => {
    light.fill(0);
    const across = gridX / area.columns;
    for (let i = 0; i < TOTAL; i++) {
      if (mode[i] === FREE) continue;
      const column = (px[i] / area.columns + 0.5) * gridX;
      const row = (0.5 - py[i] / area.rows) * gridY;
      if (column < 0 || row < 0 || column >= gridX || row >= gridY) continue;
      const strength = (size[i] * across * (0.42 + heat[i] * 2.6)) / (1 + pz[i] * 0.07);
      const at = ((row | 0) * gridX + (column | 0)) * 3;
      light[at] += red[i] * strength;
      light[at + 1] += green[i] * strength;
      light[at + 2] += blue[i] * strength;
    }
    for (const radius of [2, 3]) {
      soften(light, spare, 3, gridX * 3, gridX, gridY, radius);
      soften(spare, light, gridX * 3, 3, gridY, gridX, radius);
    }
    for (let at = 0; at < height.length; at++) {
      wall[at * 4] = light[at * 3];
      wall[at * 4 + 1] = light[at * 3 + 1];
      wall[at * 4 + 2] = light[at * 3 + 2];
      wall[at * 4 + 3] = height[at];
    }
  };

  const pack = () => {
    let count = 0;
    for (let i = 0; i < TOTAL; i++) {
      if (mode[i] === FREE) continue;
      const at = count++ * STRIDE;
      const isSpark = mode[i] === SPARK;
      instances[at] = px[i];
      instances[at + 1] = py[i];
      instances[at + 2] = pz[i];
      instances[at + 3] = isSpark ? heat[i] + 1 : heat[i];
      instances[at + 4] = qx[i];
      instances[at + 5] = qy[i];
      instances[at + 6] = qz[i];
      instances[at + 7] = qw[i];
      instances[at + 8] = vx[i];
      instances[at + 9] = vy[i];
      instances[at + 10] = vz[i];
      instances[at + 11] = isSpark ? size[i] * Math.min(1, heat[i] * 2) : size[i];
      instances[at + 12] = red[i];
      instances[at + 13] = green[i];
      instances[at + 14] = blue[i];
      instances[at + 15] = length[i];
    }
    return count;
  };

  return {
    instances,
    get wall() {
      return wall;
    },
    get wallSize(): [number, number] {
      return [gridX, gridY];
    },
    setArea(next, newReach, newLens) {
      area = { ...next };
      reach = newReach;
      lens = newLens;
      floor = (area.rows - 1) / 2 - area.bottom - 2;
      gridX = Math.ceil(area.columns / 2);
      gridY = Math.ceil(area.rows / 2);
      wall = new Float32Array(gridX * gridY * 4);
      light = new Float32Array(gridX * gridY * 3);
      spare = new Float32Array(gridX * gridY * 3);
      height = new Float32Array(gridX * gridY);
      speed = new Float32Array(gridX * gridY);
    },
    place(shape, colors) {
      mode.fill(FREE);
      leaving.fill(0);
      assign(shape, colors);
      burstAt = -1;
      charge = -1;
      landed = letters;
      for (let i = 0; i < MAX_BLOCKS; i++) {
        if (mode[i] === FREE) continue;
        [px[i], py[i], pz[i]] = [hx[i], hy[i], 0];
        [vx[i], vy[i], vz[i], wx[i], wy[i], wz[i]] = [0, 0, 0, 0, 0, 0];
        [qx[i], qy[i], qz[i], qw[i]] = [0, 0, 0, 1];
        size[i] = 1;
        length[i] = REST_LENGTH;
        heat[i] = 0;
        paint(i);
      }
    },
    show(shape, colors, how, x, y, strength) {
      centerX = x;
      centerY = y;
      exit = how;
      power = strength;
      charge = -1;
      burstAt = -1;
      assign(shape, colors);
      let farthest = 0;
      for (let i = 0; i < MAX_BLOCKS; i++) {
        if (mode[i] === FREE) continue;
        const distance = Math.hypot(px[i] - x, py[i] - y);
        const delay =
          how === "burst" ? (distance / reach) * 0.13
          : how === "drop" ? (px[i] / area.columns + 0.5) * 0.3 + lucky[i] * 0.08
          : lucky[i] * 0.1;
        farthest = Math.max(farthest, delay);
        // Blocks already in the air join in at once.
        wait[i] = clock + (mode[i] === HOME ? delay : 0) + 0.0001;
        mode[i] = LOOSE;
      }
      gap = how === "type" ? 0.02 : 0.075;
      if (how === "burst") burst(strength);
      if (how === "implode") burstAt = clock + 0.42;
      gather({ burst: 0.42, swirl: 0.75, drop: 0.8, implode: 0.8, type: 0 }[how]);
      if (how === "type") slamAt = clock + 0.24;
    },
    hold(x, y) {
      if (charge < 0) {
        charge = 0;
        burstAt = -1;
        for (let i = 0; i < MAX_BLOCKS; i++)
          if (mode[i] !== FREE) {
            mode[i] = HELD;
            spin(i, 7);
          }
      }
      centerX = x;
      centerY = y;
    },
    drop() {
      if (charge < 0) return;
      charge = -1;
      for (let i = 0; i < MAX_BLOCKS; i++) if (mode[i] === HELD) mode[i] = GATHER;
      gather(0);
    },
    thump() {
      push(0, 0, reach * 0.3, -7);
      for (let i = 0; i < MAX_BLOCKS; i++)
        if (mode[i] === HOME) {
          heat[i] = 1;
          if (lucky[i] < 0.06) spark(px[i], py[i], 4, 1.1, i);
        }
    },
    brush(x, y, dx, dy) {
      if (charge >= 0) return;
      const radius = reach * 0.1;
      const fast = Math.min(1, Math.hypot(dx, dy) / 6);
      for (let i = 0; i < MAX_BLOCKS; i++) {
        if (mode[i] !== HOME) continue;
        const distance = ((px[i] - x) ** 2 + (py[i] - y) ** 2) / (radius * radius);
        if (distance > 4) continue;
        const near = Math.exp(-distance);
        vx[i] += dx * near * 14;
        vy[i] += dy * near * 14;
        vz[i] += fast * near * reach * (0.35 + lucky[i] * 0.5);
        wx[i] -= dy * near * 1.6;
        wy[i] += dx * near * 1.6;
        heat[i] = Math.max(heat[i], fast * near * 0.4);
      }
      push(x, y, 5, fast * 1.6);
    },
    step(elapsed) {
      const slices = Math.max(1, Math.ceil(elapsed / LONGEST_STEP));
      if (elapsed > 0) for (let n = 0; n < slices; n++) move(elapsed / slices);
      shine();
      return pack();
    },
  };
}

/** A running average along one direction, for light that spreads. */
function soften(
  from: Float32Array, to: Float32Array, step: number, lineStep: number, count: number, lines: number, radius: number,
) {
  const share = 1 / (radius * 2 + 1);
  for (let line = 0; line < lines; line++)
    for (let channel = 0; channel < 3; channel++) {
      const start = line * lineStep + channel;
      let sum = 0;
      for (let i = 0; i <= radius && i < count; i++) sum += from[start + i * step];
      for (let i = 0; i < count; i++) {
        to[start + i * step] = sum * share;
        if (i + radius + 1 < count) sum += from[start + (i + radius + 1) * step];
        if (i - radius >= 0) sum -= from[start + (i - radius) * step];
      }
    }
}
