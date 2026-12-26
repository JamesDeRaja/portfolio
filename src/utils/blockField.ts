import { formingGlsl, type Zone } from "./formingZone";
import { turboGlsl } from "./turbo";

/** 125 × 80 = 10,000 blocks, matching the workload in the Unity instancing study. */
const COLUMNS = 125;
const ROWS = 80;
export const BLOCK_COUNT = COLUMNS * ROWS;

const MAX_WAVES = 4;
const CAMERA_HEIGHT = 17;
const CAMERA_PITCH = 0.165;
const FRONT_ROW = 24;
/** Horizontal coverage at which the field still reaches both screen edges. */
const MAX_TAN_X = 0.57;
const TAN_Y = 0.364;

export type DrawMode = "instanced" | "separate";

const vertexShader = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_position;
layout(location = 1) in float a_shade;
uniform int u_base;
uniform float u_time;
uniform vec2 u_tan;
uniform vec2 u_pitch;
uniform float u_cameraX;
uniform vec3 u_pointer;
uniform vec3 u_waves[${MAX_WAVES}];
out vec3 v_color;
out float v_fog;
${turboGlsl}
void main() {
  // The only difference between modes: u_base walks 0..9999 when every block is
  // its own draw call; gl_InstanceID does when they share one.
  int id = u_base + gl_InstanceID;
  vec2 cell = vec2(float(id % ${COLUMNS}) - ${(COLUMNS - 1) / 2}.0, -float(id / ${COLUMNS}) - ${FRONT_ROW}.0);

  float t = u_time;
  float h = sin(cell.x * 0.11 + t * 0.55) * cos(cell.y * 0.13 - t * 0.4);
  h += 0.6 * sin(cell.x * 0.061 - cell.y * 0.17 + t * 0.7);
  h += 0.35 * sin(cell.x * 0.29 + cell.y * 0.21 - t * 0.9);
  h = pow(max(0.0, h * 0.27 + 0.36), 1.7);

  vec2 toPointer = cell - u_pointer.xy;
  h += u_pointer.z * 0.75 * exp(-dot(toPointer, toPointer) / 42.0);

  for (int i = 0; i < ${MAX_WAVES}; i++) {
    float age = t - u_waves[i].z;
    if (age < 0.0 || age > 5.0) continue;
    float ring = distance(cell, u_waves[i].xy) - age * 22.0;
    h += 0.8 * exp(-ring * ring / 14.0) * exp(-age * 0.75);
  }

  float height = 0.4 + h * 7.5;
  vec3 world = vec3(cell.x + a_position.x * 0.92, a_position.y * height, cell.y + a_position.z * 0.92);
  vec3 view = world - vec3(u_cameraX, ${CAMERA_HEIGHT}.0, 0.0);
  view = vec3(view.x, view.y * u_pitch.x - view.z * u_pitch.y, view.y * u_pitch.y + view.z * u_pitch.x);

  float near = 1.0, far = 160.0;
  gl_Position = vec4(view.x / u_tan.x, view.y / u_tan.y,
    (-(far + near) * view.z - 2.0 * far * near) / (far - near), -view.z);

  float shade = a_shade * mix(0.45, 1.0, a_position.y);
  v_color = turbo(0.06 + h * 0.86 * mix(0.8, 1.0, a_position.y)) * shade;
  v_fog = smoothstep(${FRONT_ROW + ROWS * 0.45}.0, ${FRONT_ROW + ROWS}.0, -cell.y);
}`;

const fragmentShader = `#version 300 es
precision mediump float;
in vec3 v_color;
in float v_fog;
uniform vec3 u_paper;
out vec4 color;
void main() { color = vec4(mix(v_color, u_paper, v_fog), 1.0); }`;

/** Side of one pixel of the dissolving scene, in CSS pixels. */
const CELL = 4;

/** Covers the part being dissolved with the scene itself, fading out downwards. */
const veilVertex = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;
const veilFragment = `#version 300 es
precision highp float;
uniform sampler2D u_scene;
uniform vec3 u_paper;
uniform vec2 u_view;
uniform float u_ratio, u_front, u_soft;
out vec4 color;
void main() {
  float y = u_view.y - gl_FragCoord.y / u_ratio;
  vec3 scene = texelFetch(u_scene, ivec2(gl_FragCoord.xy), 0).rgb;
  color = vec4(mix(scene, u_paper, clamp((y - u_front) / u_soft, 0., 1.)), 1.);
}`;

/** The same part again as loose pixels, coloured by whatever the scene shows there right now. */
const crumbVertex = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D u_scene;
uniform vec2 u_view;
uniform float u_ratio;
uniform int u_columns, u_first;
out vec4 v_color;
${formingGlsl}
float luck(int n) {
  uint x = uint(n) * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return float((x >> 22u) ^ x) / 4294967295.;
}
vec3 seen(vec2 at) { return textureLod(u_scene, vec2(at.x, u_view.y - at.y) / u_view, 0.).rgb; }
void main() {
  int id = u_first + gl_VertexID;
  vec2 place = (vec2(id % u_columns, id / u_columns) + .5) * ${CELL}.;
  float k = settling(place.y, luck(id));
  float near = eased(k);
  vec2 at = place + astray(vec2(luck(id + 400009), luck(id + 800029)), near);
  vec2 clip = at / u_view * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
  gl_PointSize = max(1., ${CELL}. * mix(.5, 1.05, near) * u_ratio);
  float alpha = handover(place.y, k);
  vec3 tint = .25 * (seen(place - 1.) + seen(place + 1.) + seen(place + vec2(1., -1.)) + seen(place + vec2(-1., 1.)));
  v_color = vec4(tint * alpha, alpha);
}`;
const crumbFragment = `#version 300 es
precision mediump float;
in vec4 v_color;
out vec4 color;
void main() { color = v_color; }`;

/** Top, front, left and right faces. The back and base can never be seen. */
function blockGeometry() {
  const faces: [number, number[][]][] = [
    [1, [[-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5], [-0.5, 1, -0.5]]],
    [0.72, [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5]]],
    [0.52, [[0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, -0.5], [0.5, 1, 0.5]]],
    [0.52, [[-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5]]],
  ];
  return new Float32Array(
    faces.flatMap(([shade, corners]) =>
      [0, 1, 2, 0, 2, 3].flatMap((corner) => [...corners[corner], shade]),
    ),
  );
}

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (!gl.isContextLost()) console.warn("Block field:", gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

export interface BlockField {
  resize: () => void;
  setPaper: (rgb: [number, number, number]) => void;
  /** Pointer position in clip space, or null once it leaves. */
  point: (position: [number, number] | null) => void;
  wave: (position: [number, number]) => void;
  draw: (seconds: number, mode: DrawMode) => void;
  /**
   * Draws one frame and waits for the GPU to finish it, returning the total
   * milliseconds. Timing draw() alone would miss most of the cost, because
   * browsers queue draw calls and run them after the function returns.
   */
  measure: (seconds: number, mode: DrawMode) => number;
  /** Breaks the frame just drawn into pixels below a line. `front` is counted from its top. */
  dissolve: (zone: Zone) => void;
  dispose: () => void;
}

export function createBlockField(canvas: HTMLCanvasElement): BlockField | null {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return null;
  const program = compile(gl, vertexShader, fragmentShader);
  if (!program) return null;

  const geometry = blockGeometry();
  const vertices = geometry.length / 4;
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const base = uniform("u_base");
  const time = uniform("u_time");
  const tan = uniform("u_tan");
  const cameraX = uniform("u_cameraX");
  const pointerUniform = uniform("u_pointer");
  const wavesUniform = uniform("u_waves");
  const paper = uniform("u_paper");
  const cos = Math.cos(CAMERA_PITCH);
  const sin = Math.sin(CAMERA_PITCH);
  gl.uniform2f(uniform("u_pitch"), cos, sin);

  // Built the first time it is needed. The scene is kept in a texture so its pixels know their colours.
  let breaking: ReturnType<typeof prepareBreaking> | undefined;
  const prepareBreaking = () => {
    const [veil, crumbs] = [compile(gl, veilVertex, veilFragment), compile(gl, crumbVertex, crumbFragment)];
    if (!veil || !crumbs) return null;
    const scene = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, scene);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    const passes = [veil, crumbs].map((pass) => {
      const places = new Map<string, WebGLUniformLocation | null>();
      const at = (name: string) => {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(pass, name));
        return places.get(name) ?? null;
      };
      return { pass, at };
    });
    return { veil, crumbs, passes, scene, empty: gl.createVertexArray(), width: 0, height: 0 };
  };
  let paperColor: [number, number, number] = [0, 0, 0];

  let tanX = MAX_TAN_X;
  let tanY = TAN_Y;
  let camera = 0;
  let cameraTarget = 0;
  let now = 0;
  let nextWave = 0;
  const pointer = { x: 0, z: -50, strength: 0, target: 0 };
  const waves = new Float32Array(MAX_WAVES * 3).fill(-100);

  /** Where a clip-space position lands on the field, or null above the horizon. */
  const toGround = ([x, y]: [number, number]) => {
    const up = y * tanY;
    const dirY = up * cos - sin;
    const dirZ = -up * sin - cos;
    if (dirY > -0.05) return null;
    const distance = (CAMERA_HEIGHT - 2) / -dirY;
    return { x: camera + x * tanX * distance, z: dirZ * distance };
  };

  const pixel = new Uint8Array(4);
  const draw = (seconds: number, mode: DrawMode) => {
    now = seconds;
    pointer.strength += (pointer.target - pointer.strength) * 0.08;
    camera += (cameraTarget - camera) * 0.04;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(time, seconds);
    gl.uniform1f(cameraX, camera);
    gl.uniform3f(pointerUniform, pointer.x, pointer.z, pointer.strength);
    gl.uniform3fv(wavesUniform, waves);
    if (mode === "instanced") {
      gl.uniform1i(base, 0);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, vertices, BLOCK_COUNT);
      return;
    }
    for (let id = 0; id < BLOCK_COUNT; id++) {
      gl.uniform1i(base, id);
      gl.drawArrays(gl.TRIANGLES, 0, vertices);
    }
  };

  return {
    resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const aspect = width / height;
      tanX = Math.min(MAX_TAN_X, TAN_Y * aspect);
      tanY = tanX / aspect;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(tan, tanX, tanY);
    },
    setPaper([r, g, b]) {
      paperColor = [r, g, b];
      gl.clearColor(r, g, b, 1);
      gl.uniform3f(paper, r, g, b);
    },
    point(position) {
      const ground = position && toGround(position);
      pointer.target = ground ? 1 : 0;
      if (position) cameraTarget = position[0] * 2.5;
      if (ground) Object.assign(pointer, ground);
    },
    wave(position) {
      const ground = toGround(position);
      if (!ground) return;
      waves.set([ground.x, ground.z, now], nextWave * 3);
      nextWave = (nextWave + 1) % MAX_WAVES;
    },
    draw,
    measure(seconds, mode) {
      const started = performance.now();
      draw(seconds, mode);
      // Reading a pixel back is the only portable way to wait for the GPU.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return performance.now() - started;
    },
    dissolve({ front, band, soft }) {
      const [wide, tall] = [canvas.clientWidth, canvas.clientHeight];
      if (front >= tall || band < 1) return;
      breaking ??= prepareBreaking();
      if (!breaking) return;
      const { veil, passes, scene, empty } = breaking;
      const ratio = canvas.width / wide;
      const top = Math.max(0, Math.floor(front) - 2);
      const rows = Math.min(canvas.height, Math.ceil((tall - top) * ratio));
      gl.bindTexture(gl.TEXTURE_2D, scene);
      if (breaking.width !== canvas.width || breaking.height !== canvas.height) {
        [breaking.width, breaking.height] = [canvas.width, canvas.height];
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, canvas.width, canvas.height, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
      }
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, canvas.width, rows);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(empty);
      for (const { pass, at } of passes) {
        gl.useProgram(pass);
        gl.uniform2f(at("u_view"), wide, tall);
        gl.uniform1f(at("u_ratio"), ratio);
        gl.uniform1f(at("u_front"), front);
        gl.uniform1f(at("u_soft"), soft);
        if (pass === veil) {
          gl.uniform3f(at("u_paper"), ...paperColor);
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(0, 0, canvas.width, rows);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.disable(gl.SCISSOR_TEST);
          continue;
        }
        const columns = Math.ceil(wide / CELL);
        const first = Math.floor(top / CELL);
        const last = Math.ceil(Math.min(tall, front + band) / CELL);
        gl.uniform1f(at("u_band"), band);
        gl.uniform1i(at("u_columns"), columns);
        gl.uniform1i(at("u_first"), first * columns);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        if (last > first) gl.drawArrays(gl.POINTS, 0, (last - first) * columns);
        gl.disable(gl.BLEND);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.bindVertexArray(vao);
      gl.useProgram(program);
    },
    dispose() {
      if (breaking) {
        gl.deleteProgram(breaking.veil);
        gl.deleteProgram(breaking.crumbs);
        gl.deleteTexture(breaking.scene);
        gl.deleteVertexArray(breaking.empty);
      }
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}
