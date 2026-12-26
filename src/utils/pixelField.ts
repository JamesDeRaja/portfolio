import { formingGlsl, type Zone } from "./formingZone";
import type { Pixels } from "./pixelSnapshot";

/** Room above the front for pixels that have just settled. */
const HEADROOM = 24;
const SHARPEST = 2;
const BYTES = 16;

const vertex = `#version 300 es
precision highp float;
in vec2 a_place;
in vec4 a_color;
in vec4 a_luck;
uniform vec2 u_origin, u_view;
uniform float u_size, u_ratio;
out vec4 v_color;
${formingGlsl}
void main() {
  float slot = u_origin.y + a_place.y;
  float k = settling(slot, a_luck.x);
  float near = eased(k);
  vec2 at = u_origin + a_place + astray(a_luck.yz, near);
  vec2 clip = at / u_view * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);

  float cover = min(1., .25 + a_color.a);
  gl_PointSize = max(1., u_size * mix(.5, mix(.7, 1.05, cover), near) * u_ratio);
  float alpha = handover(slot, k) * cover;
  v_color = vec4(a_color.rgb * alpha, alpha);
}`;

const fragment = `#version 300 es
precision mediump float;
in vec4 v_color;
out vec4 color;
void main() { color = v_color; }`;

export interface Cloud {
  pixels: Pixels;
  shape: WebGLVertexArrayObject | null;
  buffer: WebGLBuffer | null;
}

export interface Placed {
  cloud: Cloud;
  left: number;
  top: number;
  /** How much further along it is than its place on the screen says, for pinned scenes. */
  ahead: number;
}

export interface PixelField {
  load: (pixels: Pixels) => Cloud;
  free: (cloud: Cloud) => void;
  /** Draws every element that is in the zone, as it looks at this exact scroll position. */
  draw: (zone: Zone, visible: Placed[]) => void;
  dispose: () => void;
}

/** The same "random" numbers every time, so an element always comes together the same way. */
const luck = (index: number) => {
  let value = Math.imul(index + 1, 0x9e3779b1);
  value = Math.imul(value ^ (value >>> 15), 0x85ebca6b);
  return (value ^ (value >>> 13)) >>> 0;
};

/**
 * One see-through strip of canvas along the bottom of the screen. It is placed in the document
 * rather than fixed, so pixels stay glued to the page even while a phone is mid-flick.
 */
export function createPixelField(layer: HTMLElement): PixelField | null {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false });
  if (!context) return null;
  const gl = context;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  ["a_place", "a_color", "a_luck"].forEach((name, slot) => gl.bindAttribLocation(program, slot, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn("Pixel field:", gl.getProgramInfoLog(program));
    return null;
  }
  const at = (name: string) => gl.getUniformLocation(program, name);
  const places = {
    origin: at("u_origin"), view: at("u_view"), front: at("u_front"), band: at("u_band"),
    soft: at("u_soft"), size: at("u_size"), ratio: at("u_ratio"),
  };
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  canvas.hidden = true;
  layer.append(canvas);
  let [width, height, ratio] = [0, 0, 1];

  return {
    load(pixels) {
      const bytes = new ArrayBuffer(pixels.count * BYTES);
      const floats = new Float32Array(bytes);
      const raw = new Uint8Array(bytes);
      const whole = new Uint32Array(bytes);
      for (let i = 0; i < pixels.count; i++) {
        floats[i * 4] = pixels.places[i * 2];
        floats[i * 4 + 1] = pixels.places[i * 2 + 1];
        raw.set(pixels.colors.subarray(i * 4, i * 4 + 4), i * BYTES + 8);
        whole[i * 4 + 3] = luck(i);
      }
      const shape = gl.createVertexArray();
      const buffer = gl.createBuffer();
      gl.bindVertexArray(shape);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
      for (let slot = 0; slot < 3; slot++) gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, BYTES, 0);
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, BYTES, 8);
      gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, BYTES, 12);
      return { pixels, shape, buffer };
    },
    free({ shape, buffer }) {
      gl.deleteVertexArray(shape);
      gl.deleteBuffer(buffer);
    },
    draw({ front, band, soft }, visible) {
      if (canvas.hidden !== !visible.length) canvas.hidden = !visible.length;
      if (!visible.length) return;
      const wide = document.documentElement.clientWidth;
      const tall = Math.ceil(band + HEADROOM);
      const sharp = Math.min(window.devicePixelRatio || 1, SHARPEST);
      if (wide !== width || tall > height || sharp !== ratio) {
        [width, height, ratio] = [wide, Math.max(tall, height), sharp];
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      const top = Math.round(front - HEADROOM);
      canvas.style.transform = `translateY(${top - layer.getBoundingClientRect().top}px)`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(places.view, width, height);
      gl.uniform1f(places.band, band);
      gl.uniform1f(places.soft, soft);
      gl.uniform1f(places.ratio, ratio);
      for (const { cloud, left, top: y, ahead } of visible) {
        const { rows, size } = cloud.pixels;
        const row = (screen: number) => Math.min(rows.length - 1, Math.max(0, Math.floor((screen - y) / size)));
        const from = rows[row(front + ahead - size)];
        const count = rows[Math.min(rows.length - 1, row(front + ahead + band) + 1)] - from;
        if (!count) continue;
        gl.uniform2f(places.origin, left, y - top);
        gl.uniform1f(places.front, front + ahead - top);
        gl.uniform1f(places.size, size);
        gl.bindVertexArray(cloud.shape);
        gl.drawArrays(gl.POINTS, from, count);
      }
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
