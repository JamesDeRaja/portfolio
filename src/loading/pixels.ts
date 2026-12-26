import { spellName } from "../utils/blockWords";
import { layWall, projector, REST_LENGTH } from "../utils/wallLayout";

/** The most loose pixels the words are made of. */
const PIXELS = 4600;
/** Seconds until the last pixel has landed. */
const FORMED = 1.3;
/** Seconds the pixels take to meet the real blocks. */
const MEETING = 0.32;

export interface Scene {
  width: number;
  height: number;
  ratio: number;
  /** Share of the height free for words. */
  bottom: number;
  /** Colours of the words at the top and bottom, from 0 to 1, or none while the words are not known yet. */
  colors: [number[], number[]] | null;
}

export interface Pixels {
  /** Sends every pixel to a real block: six numbers each, as given by the stage. */
  meet: (places: Float32Array) => void;
  stop: () => void;
}

const wallShader = `
attribute vec4 a_place;
attribute vec2 a_look;
uniform vec2 u_view, u_middle;
uniform float u_time, u_ratio, u_lit;
varying vec4 v_color;
void main() {
  float far = distance(a_place.xy, u_middle), reach = length(u_view) * .5;
  float shown = smoothstep(0., .25, u_time * 1.5 - far / reach - a_look.x * .12);
  // Rings run out through the wall for as long as things are loading.
  float ring = 0.;
  for (int i = 0; i < 2; i++) {
    float past = (mod(u_time * .72 + float(i) * .5, 1.) * 1.7 * reach - far - a_look.x * 18.) / 46.;
    ring += exp(-past * past) * step(float(i) * .69, u_time);
  }
  gl_Position = vec4(a_place.xy / u_view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = a_place.z * (.9 + ring * .1) * shown * u_ratio;
  vec3 stone = vec3(.118, .085, .155) * (.85 + a_look.x * .5);
  vec3 warm = vec3(1., .47, .13);
  v_color = vec4(stone + stone * ring * 1.6 + warm * (a_look.y * u_lit * (.12 + .24 * a_look.x) + ring * .05), a_place.w);
}`;

const letterShader = `
attribute vec3 a_home, a_next, a_color, a_shade;
attribute vec4 a_luck;
uniform vec2 u_view, u_middle;
uniform float u_time, u_ratio, u_start, u_meet;
varying vec4 v_color;
void main() {
  float reach = length(u_view) * .5;
  float meet = smoothstep(a_luck.y * .3, .7 + a_luck.y * .3, u_meet);
  vec3 home = mix(a_home, a_next, meet);
  // A slow whirl of loose pixels, some close to the eye, that is drawn in to spell the words.
  float angle = a_luck.x * 6.28318 + u_time * (.5 + .7 * a_luck.z);
  float wide = reach * (.16 + 1. * sqrt(a_luck.w)) * (1. + .3 * exp(-u_time * 3.));
  vec2 loose = u_middle + vec2(cos(angle), sin(angle) * .82) * wide;
  float begin = u_start + .04 + a_luck.y * .3 + home.x / u_view.x * .26;
  float k = clamp((u_time - begin) / (.42 + .24 * a_luck.z), 0., 1.);
  float rest = k - 1.;
  float near = 1. + 2.1 * rest * rest * rest + 1.1 * rest * rest;
  vec2 way = home.xy - loose;
  vec2 at = loose + way * near + vec2(-way.y, way.x) * sin(k * 3.14159) * .24;
  float since = u_time - begin - (.42 + .24 * a_luck.z);
  float hit = since > 0. ? exp(-since * 7.) : 0.;
  // Once in place, light runs across the words every so often.
  float sweep = (mod(u_time - u_start - 1.1, 1.7) * 1.5 - (at.x + at.y * .5) / u_view.x) * 9.;
  float glint = step(1.1, u_time - u_start) * exp(-sweep * sweep) * (1. - u_meet);
  float close = a_luck.y * a_luck.y * a_luck.y;
  gl_Position = vec4(at / u_view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  gl_PointSize = mix(home.z * (.35 + 2.4 * close), home.z * .95, near) * (1. + hit * .7 + glint * .12) * u_ratio;
  float alpha = smoothstep(-.05, .1, u_time - a_luck.z * .08) * mix(.9 - .5 * close, 1., k);
  vec3 color = mix(a_color, a_shade, meet);
  color = mix(color, vec3(1., .95, .85), hit * .75 + glint * .4);
  v_color = vec4(color, alpha);
}`;

const paint = `
precision mediump float;
varying vec4 v_color;
void main() { gl_FragColor = vec4(v_color.rgb * v_color.a, v_color.a); }`;

/** Pairs every pixel with the nearest block still without one, then with the nearest of all. */
function pairUp(homes: Float32Array, places: Float32Array, known: boolean): Float32Array {
  const [count, blocks] = [homes.length / 3, places.length / 6];
  const paired = new Float32Array(count * 6);
  const taken = new Uint8Array(count);
  const give = (i: number, block: number) => paired.set(places.subarray(block * 6, block * 6 + 6), i * 6);
  if (!known) {
    for (let i = 0; i < count; i++) give(i, i % blocks);
    return paired;
  }
  const nearest = (x: number, y: number, list: Float32Array, step: number, total: number, free: boolean) => {
    let [best, least] = [0, Infinity];
    for (let i = 0; i < total; i++) {
      if (free && taken[i]) continue;
      const far = (list[i * step] - x) ** 2 + (list[i * step + 1] - y) ** 2;
      if (far < least) [best, least] = [i, far];
    }
    return best;
  };
  for (let block = 0; block < Math.min(blocks, count); block++) {
    const i = nearest(places[block * 6], places[block * 6 + 1], homes, 3, count, true);
    taken[i] = 1;
    give(i, block);
  }
  for (let i = 0; i < count; i++)
    if (!taken[i]) give(i, nearest(homes[i * 3], homes[i * 3 + 1], places, 6, blocks, false));
  return paired;
}

/** Draws the opening while the page is still loading. Runs on its own thread where it can. */
export function startPixels(
  canvas: HTMLCanvasElement | OffscreenCanvas, { width, height, ratio, bottom, colors }: Scene, onMet: () => void,
): Pixels | null {
  const context = canvas.getContext("webgl", { antialias: false, depth: false }) as WebGLRenderingContext | null;
  if (!context) return null;
  const gl = context;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const build = (vertex: string) => {
    const program = gl.createProgram();
    if (!program) return null;
    for (const [type, source] of [[gl.VERTEX_SHADER, `precision highp float;${vertex}`], [gl.FRAGMENT_SHADER, paint]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("Loading pixels:", gl.getProgramInfoLog(program));
      return null;
    }
    const fields = new Map<string, WebGLBuffer | null>();
    return {
      program,
      set(name: string, value: number) {
        gl.uniform1f(gl.getUniformLocation(program, name), value);
      },
      fill(name: string, values: Float32Array) {
        if (!fields.has(name)) fields.set(name, gl.createBuffer());
        gl.bindBuffer(gl.ARRAY_BUFFER, fields.get(name) ?? null);
        gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
      },
      use(count: number) {
        gl.useProgram(program);
        for (const [name, buffer] of fields) {
          const slot = gl.getAttribLocation(program, name);
          if (slot < 0) continue;
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.enableVertexAttribArray(slot);
          gl.vertexAttribPointer(slot, (gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE) as number) / 4 / count, gl.FLOAT, false, 0, 0);
        }
      },
    };
  };
  const wall = build(wallShader);
  const letters = build(letterShader);
  if (!wall || !letters) return null;

  const laid = layWall(width / height, bottom);
  const { columns, rows } = laid.area;
  const place = projector(laid, width, height);
  const [middleX, middleY] = [width / 2, (((laid.area.top + laid.area.bottom) / 2 / rows - 0.5) * 1.16 + 0.5) * height];
  const cells = colors ? spellName(laid.area).cells : [];
  const spelled = cells.length / 4;

  // Light the letters will throw on the wall around them.
  let glow = new Float32Array(columns * rows);
  for (let i = 0; i < spelled; i++) glow[cells[i * 4 + 1] * columns + cells[i * 4]] = 1;
  for (const [step, radius] of [[1, 5], [columns, 5], [1, 3], [columns, 3]]) {
    const next = new Float32Array(glow.length);
    for (let i = 0; i < glow.length; i++)
      for (let n = -radius; n <= radius; n++) next[i] += (glow[i + n * step] ?? 0) / (radius * 2 + 1);
    glow = next;
  }
  const count = columns * rows;
  const places = new Float32Array(count * 4);
  const looks = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const [column, row] = [i % columns, Math.floor(i / columns)];
    const luck = Math.random();
    const [x, y, size] = place(column - (columns - 1) / 2, (rows - 1) / 2 - row, -luck * 0.7);
    const rim = Math.max(Math.abs(column / columns - 0.5), Math.abs(row / rows - 0.5)) * 2;
    places.set([x, y, size, 1 - Math.min(1, Math.max(0, (rim - 0.62) / 0.36))], i * 4);
    looks.set([luck, glow[i]], i * 2);
  }
  wall.fill("a_place", places);
  wall.fill("a_look", looks);

  const homes = new Float32Array(PIXELS * 3);
  const shades = new Float32Array(PIXELS * 3);
  const luck = new Float32Array(PIXELS * 4).map(() => Math.random());
  const cellSize = place(0, 0, 0)[2];
  for (let i = 0; i < PIXELS; i++) {
    if (!spelled || !colors) {
      homes.set([middleX, middleY, cellSize], i * 3);
      shades.set([1, 0.42 + Math.random() * 0.4, 0.3 + Math.random() * 0.4], i * 3);
      continue;
    }
    const at = (i % spelled) * 4;
    homes.set(place(cells[at] - (columns - 1) / 2, (rows - 1) / 2 - cells[at + 1], REST_LENGTH), i * 3);
    const vary = (0.86 + Math.random() * 0.28) ** (1 / 2.2);
    const [top, end] = colors;
    // Blended in light, not in screen values, as the real blocks are.
    shades.set(top.map((part, n) => (part ** 2.2 + (end[n] ** 2.2 - part ** 2.2) * cells[at + 3]) ** (1 / 2.2) * vary), i * 3);
  }
  letters.fill("a_home", homes);
  letters.fill("a_next", homes);
  letters.fill("a_color", shades);
  letters.fill("a_shade", shades);
  letters.fill("a_luck", luck);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(23 / 255, 16 / 255, 31 / 255, 1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (const { program, set } of [wall, letters]) {
    gl.useProgram(program);
    gl.uniform2f(gl.getUniformLocation(program, "u_view"), width, height);
    gl.uniform2f(gl.getUniformLocation(program, "u_middle"), middleX, middleY);
    set("u_ratio", ratio);
  }

  const later = (run: () => void) =>
    typeof requestAnimationFrame === "function" ? requestAnimationFrame(run) : Number(setTimeout(run, 16));
  const from = performance.now();
  let start = spelled ? 0 : 1e6;
  let meeting = -1;
  let met = false;
  let stopped = false;
  const draw = () => {
    if (stopped) return;
    later(draw);
    const time = (performance.now() - from) / 1000;
    const meet = meeting < 0 ? 0 : Math.min(1, (time - meeting) / MEETING);
    gl.clear(gl.COLOR_BUFFER_BIT);
    wall.use(count);
    wall.set("u_time", time);
    wall.set("u_lit", Math.min(1, Math.max(0, (time - start - 0.45) / 0.7)));
    gl.drawArrays(gl.POINTS, 0, count);
    letters.use(PIXELS);
    letters.set("u_time", time);
    letters.set("u_start", start);
    letters.set("u_meet", meet);
    gl.drawArrays(gl.POINTS, 0, PIXELS);
    if (met || meet < 1 || time < start + FORMED) return;
    met = true;
    onMet();
  };
  draw();

  return {
    meet(blocks) {
      if (!blocks.length) return onMet();
      const next = pairUp(homes, blocks, spelled > 0);
      const [spots, tints] = [new Float32Array(PIXELS * 3), new Float32Array(PIXELS * 3)];
      for (let i = 0; i < PIXELS; i++) {
        spots.set(next.subarray(i * 6, i * 6 + 3), i * 3);
        tints.set(next.subarray(i * 6 + 3, i * 6 + 6), i * 3);
      }
      letters.fill("a_next", spots);
      letters.fill("a_shade", tints);
      const now = (performance.now() - from) / 1000;
      // Words that were not known until now start to form at once.
      if (!spelled) {
        letters.fill("a_home", spots);
        start = now;
      }
      meeting = now;
    },
    stop() {
      stopped = true;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
