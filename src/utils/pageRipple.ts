import type { Shot } from "./pixelSnapshot";

/** Width of the ripple: where the old page has come apart and the new one is not finished. */
const BAND = { share: 0.42, least: 260, most: 520 };
/** Stretch over which the real page and its pixels take over from each other. */
const SOFT = 34;
/** Pixels only travel within a tile this many cells wide, so the page seems to rearrange itself. */
const TILE = 26;
const SHARPEST = 2;
const BYTES = 24;
const DURATION = { base: 640, perPixel: 0.3 };
/** Hits hard, then slows down as it spreads, the way a wave does. */
const EASING = "cubic-bezier(.2,.42,.44,.96)";
/** Side of one tile of the ground, in CSS pixels. */
const GROUND = 11;
const SPARKS = 150;

const vertex = `#version 300 es
precision highp float;
precision highp int;
in vec4 a_way;
in vec4 a_before, a_after;
uniform vec2 u_view, u_from;
uniform float u_wave, u_band, u_size, u_ratio, u_top;
out vec4 v_color;
float luck(uint n) {
  n = n * 747796405u + 2891336453u;
  n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u;
  return float((n >> 22u) ^ n) / 4294967296.;
}
void main() {
  uint id = uint(gl_VertexID) * 3u;
  vec3 dice = vec3(luck(id), luck(id + 1u), luck(id + 2u));
  // How far the ripple has gone past where this pixel was, and past where it is going.
  float left = u_wave - distance(a_way.xy, u_from);
  float landed = u_wave - u_band - distance(a_way.zw, u_from);
  float wait = dice.x * .22 * u_band;
  float k = clamp((left - wait) / max(40., left - landed - wait), 0., 1.);
  // Thrown up at once, then drops a little past its place and springs back.
  float rest = k - 1.;
  float near = 1. + 2.5 * rest * rest * rest + 1.5 * rest * rest;
  float loose = sin(pow(k, .72) * 3.14159);
  vec2 at = mix(a_way.xy, a_way.zw, near);
  vec2 out_ = normalize(at - u_from + vec2(.01));
  at += (out_ * (16. + 74. * dice.y * dice.y) + vec2(-out_.y, out_.x) * (dice.z - .5) * 58. - vec2(0., 20. * dice.x)) * loose;
  vec2 clip = at / u_view * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
  gl_PointSize = max(1., u_size * mix(1.08, .5 + 1.9 * dice.y * dice.y * dice.y, loose) * u_ratio);
  vec4 tint = mix(a_before, a_after, smoothstep(.2, .8, k));
  // Solid before the old page goes, and until the new one is all there, so nothing shows through.
  float alpha = tint.a * smoothstep(0., ${SOFT / 2}., left) * (1. - smoothstep(${SOFT}., ${SOFT * 2}., landed));
  // The page passes under the header, and so do its pixels.
  alpha *= step(u_top, at.y);
  v_color = vec4(min(vec3(1.), tint.rgb * (1. + .55 * loose * dice.z)) * alpha, alpha);
}`;

/** The ground under the page: tiles that swell as rings pass, so bare stretches heave too. */
const groundVertex = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;
const groundFragment = `#version 300 es
precision highp float;
uniform vec2 u_view, u_from;
uniform vec3 u_accent, u_flash;
uniform float u_wave, u_band, u_ratio, u_reach;
out vec4 color;
float ring(float past, float wide) { float x = past / wide; return exp(-x * x); }
void main() {
  vec2 at = vec2(gl_FragCoord.x, u_view.y * u_ratio - gl_FragCoord.y) / u_ratio;
  vec2 tile = (floor(at / ${GROUND}.) + .5) * ${GROUND}.;
  float far = distance(tile, u_from);
  float dice = fract(sin(dot(tile, vec2(12.9898, 78.233))) * 43758.5453);
  float past = u_wave - far - dice * 16.;
  // One hard front, then smaller ones chasing it.
  float swell = ring(past - 6., 30.) + .68 * ring(past - u_band * .36, 34.) + .46 * ring(past - u_band * .7, 40.) + .26 * ring(past - u_band * 1.05, 46.);
  swell *= mix(1., .42, clamp(far / u_reach, 0., 1.));
  float side = max(abs(at.x - tile.x), abs(at.y - tile.y)) / ${(GROUND / 2).toFixed(1)};
  float inside = 1. - smoothstep(-.1, .1, side - swell * 1.05);
  float hot = smoothstep(.55, 1., swell);
  float alpha = inside * swell * (.42 + .36 * hot);
  color = vec4(mix(u_accent, u_flash, hot * .55) * alpha, alpha);
}`;

/** Struck off the thing that was tapped. */
const sparkVertex = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 u_view, u_from;
uniform vec3 u_accent, u_flash;
uniform float u_time, u_ratio;
out vec4 v_color;
float luck(uint n) {
  n = n * 747796405u + 2891336453u;
  n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u;
  return float((n >> 22u) ^ n) / 4294967296.;
}
void main() {
  uint id = uint(gl_VertexID) * 4u;
  vec4 dice = vec4(luck(id), luck(id + 1u), luck(id + 2u), luck(id + 3u));
  float life = clamp(u_time / (.32 + .42 * dice.z), 0., 1.);
  float angle = dice.x * 6.28318, fast = 90. + 520. * dice.y * dice.y;
  float gone = (1. - exp(-u_time * 4.6)) / 4.6;
  vec2 at = u_from + vec2(cos(angle), sin(angle)) * fast * gone * 1.5 + vec2(0., 420. * u_time * u_time);
  vec2 clip = at / u_view * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
  gl_PointSize = (3. + 6. * dice.w) * (1. - life * .75) * u_ratio;
  float alpha = 1. - life * life;
  v_color = vec4(mix(u_flash, u_accent, smoothstep(0., .35, life + dice.w * .2)) * alpha, alpha);
}`;

const fragment = `#version 300 es
precision mediump float;
in vec4 v_color;
out vec4 color;
void main() { color = v_color; }`;

export interface View {
  width: number;
  height: number;
}

/** Where the page was struck, and the colour it rings in. */
export interface Hit {
  from: [number, number];
  accent: [number, number, number];
  /** Bottom of the header, which the page passes under. */
  top: number;
  /** Size of the part that changes. The whole screen unless given. */
  view?: View;
  /** Left out when nobody tapped anything. */
  sparks?: boolean;
}

export interface Ripple {
  /** Sends the pixels of one page off to become the next, starting from a point on the screen. */
  start: (hit: Hit, before: Shot | null, after: Shot | null) => void;
  /** Moves the ripple to where the browser's own animation has got to: from 0 to 1, and in seconds. */
  draw: (progress: number, seconds: number) => void;
  stop: () => void;
}

const wholeScreen = (): View => ({ width: window.innerWidth, height: window.innerHeight });

/** Everything the page's style sheet needs to open the new page behind the same ripple. */
export function rippleShape([x, y]: [number, number], { width, height } = wholeScreen()) {
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const band = Math.min(BAND.most, Math.max(BAND.least, reach * BAND.share));
  const end = reach + band + SOFT * 2;
  return { band, reach, end, soft: SOFT, duration: DURATION.base + end * DURATION.perPixel, easing: EASING };
}

/** Pairs up the pixels of two pages, tile by tile, keeping neighbours together. */
function pair(before: Shot, after: Shot) {
  const { columns, rows, size } = before;
  const tiles: [number[], number[]][] = [];
  const across = Math.ceil(columns / TILE);
  let count = 0;
  for (let top = 0; top < rows; top += TILE)
    for (let left = 0; left < columns; left += TILE) {
      const lists: [number[], number[]] = [[], []];
      for (let y = top; y < Math.min(rows, top + TILE); y++)
        for (let x = left; x < Math.min(columns, left + TILE); x++) {
          const cell = y * columns + x;
          if (before.data[cell * 4 + 3] > 20) lists[0].push(cell);
          if (after.data[cell * 4 + 3] > 20) lists[1].push(cell);
        }
      tiles[(top / TILE) * across + left / TILE] = lists;
      count += Math.max(lists[0].length, lists[1].length);
    }
  const bytes = new ArrayBuffer(count * BYTES);
  const floats = new Float32Array(bytes);
  const raw = new Uint8Array(bytes);
  let at = 0;
  for (const [leaving, coming] of tiles) {
    const most = Math.max(leaving.length, coming.length);
    for (let i = 0; i < most; i++, at++) {
      const a = leaving[Math.floor((i * leaving.length) / most)];
      const b = coming[Math.floor((i * coming.length) / most)];
      const [from, to] = [a ?? b, b ?? a];
      floats[at * 6] = ((from % columns) + 0.5) * size;
      floats[at * 6 + 1] = (Math.floor(from / columns) + 0.5) * size;
      floats[at * 6 + 2] = ((to % columns) + 0.5) * size;
      floats[at * 6 + 3] = (Math.floor(to / columns) + 0.5) * size;
      const [old, next] = [a === undefined ? after : before, b === undefined ? before : after];
      for (let part = 0; part < 4; part++) {
        // Nothing to come from, or nothing to become: it fades in or out on the way.
        raw[at * BYTES + 16 + part] = part === 3 && a === undefined ? 0 : old.data[from * 4 + part];
        raw[at * BYTES + 20 + part] = part === 3 && b === undefined ? 0 : next.data[to * 4 + part];
      }
    }
  }
  return { bytes, count };
}

export function createRipple(canvas: HTMLCanvasElement): Ripple | null {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
  if (!context) return null;
  const gl = context;
  const build = (vertexSource: string, fragmentSource: string) => {
    const program = gl.createProgram();
    if (!program) return null;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    ["a_way", "a_before", "a_after"].forEach((name, slot) => gl.bindAttribLocation(program, slot, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn("Page ripple:", gl.getProgramInfoLog(program));
      return null;
    }
    const at = (name: string) => gl.getUniformLocation(program, name);
    return { program, at, wave: at("u_wave"), time: at("u_time") };
  };
  const [ground, pixels, sparks] = [build(groundVertex, groundFragment), build(vertex, fragment), build(sparkVertex, fragment)];
  if (!ground || !pixels || !sparks) return null;
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const bare = gl.createVertexArray();
  const shape = gl.createVertexArray();
  gl.bindVertexArray(shape);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (let slot = 0; slot < 3; slot++) gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, BYTES, 0);
  gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, BYTES, 16);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, BYTES, 20);
  let [count, end, struck] = [0, 0, SPARKS];

  return {
    start({ from, accent, top, view = wholeScreen(), sparks: struckBySomeone = true }, before, after) {
      const paired = before && after && before.data.length === after.data.length ? pair(before, after) : null;
      const { band, reach, end: last } = rippleShape(from, view);
      const ratio = Math.min(window.devicePixelRatio || 1, SHARPEST);
      const { width, height } = view;
      struck = struckBySomeone ? SPARKS : 0;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      [count, end] = [paired?.count ?? 0, last];
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (paired) gl.bufferData(gl.ARRAY_BUFFER, paired.bytes, gl.STATIC_DRAW);
      for (const pass of [ground, pixels, sparks]) {
        gl.useProgram(pass.program);
        gl.uniform2f(pass.at("u_view"), width, height);
        gl.uniform2f(pass.at("u_from"), ...from);
        gl.uniform3f(pass.at("u_accent"), ...accent);
        // White-hot on a dark page; on a light one white would only look washed out.
        const light = document.documentElement.classList.contains("light");
        const flash: Hit["accent"] = light ? accent : [1, 1, 1];
        gl.uniform3f(pass.at("u_flash"), ...flash);
        gl.uniform1f(pass.at("u_band"), band);
        gl.uniform1f(pass.at("u_reach"), reach);
        gl.uniform1f(pass.at("u_ratio"), ratio);
        gl.uniform1f(pass.at("u_top"), top);
        gl.uniform1f(pass.at("u_size"), before?.size ?? 1);
      }
      this.draw(0, 0);
    },
    draw(progress, seconds) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindVertexArray(bare);
      gl.useProgram(ground.program);
      gl.uniform1f(ground.wave, progress * end);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(shape);
      gl.useProgram(pixels.program);
      gl.uniform1f(pixels.wave, progress * end);
      if (count) gl.drawArrays(gl.POINTS, 0, count);
      gl.bindVertexArray(bare);
      gl.useProgram(sparks.program);
      gl.uniform1f(sparks.time, seconds);
      if (struck) gl.drawArrays(gl.POINTS, 0, struck);
    },
    stop() {
      count = 0;
      // Hands the memory of a full screen back until the next change of page.
      [canvas.width, canvas.height] = [1, 1];
      gl.bufferData(gl.ARRAY_BUFFER, 0, gl.STATIC_DRAW);
    },
  };
}
