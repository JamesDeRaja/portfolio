import { BANG, crumbFragment, crumbVertex, spaceFragment, spaceVertex, WHOLE } from "./collapseShaders";

export interface CollapseScene {
  /** The wall of work, painted at the size of the view. */
  wall: HTMLCanvasElement;
  /** Middle and radius of the full stop, in CSS pixels. */
  stop: { x: number; y: number; radius: number };
  /** The portrait, and where it sits in the view. */
  face: HTMLImageElement;
  frame: { x: number; y: number; width: number; height: number };
}

export interface CollapseStage {
  /** Leave out the scene to change only how sharply it is drawn. */
  resize: (width: number, height: number, ratio: number, scene?: CollapseScene) => void;
  /** `at` is how far the scene has been scrolled, 0 to 1. The same `at` always draws the same picture. */
  draw: (at: number) => void;
  dispose: () => void;
}

export interface CollapseEvents {
  onBang: () => void;
  onWhole: () => void;
}

const CRUMBS_PHONE = 13_000;
const CRUMBS_DESKTOP = 26_000;
const FLOATS = 14;
/** How far the swirling moves over the whole scene. */
const TURNS = 12;

/** The same "random" numbers on every visit. */
function dice() {
  let seed = 7;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

export function createCollapseStage(canvas: HTMLCanvasElement, paper: [number, number, number], events: CollapseEvents): CollapseStage | null {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!context) return null;
  const gl = context;
  const build = (vertex: string, fragment: string, slots: string[] = []) => {
    const program = gl.createProgram();
    if (!program) return null;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
        console.warn("Collapse:", gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    slots.forEach((name, slot) => gl.bindAttribLocation(program, slot, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    const known = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(program, name));
      return known.get(name) ?? null;
    };
    return { program, at };
  };
  const space = build(spaceVertex, spaceFragment);
  const crumbs = build(crumbVertex, crumbFragment, ["a_wall", "a_wallColor", "a_face", "a_faceColor", "a_luck"]);
  if (!space || !crumbs) return null;

  const picture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, picture);
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  const empty = gl.createVertexArray();
  const shape = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(shape);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  let offset = 0;
  [2, 3, 2, 3, 4].forEach((parts, slot) => {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, parts, gl.FLOAT, false, FLOATS * 4, offset);
    offset += parts * 4;
  });
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let [width, height, ratio, count] = [1, 1, 1, 0];
  let [wallCell, faceCell] = [4, 4];
  let stop = { x: 0, y: 0, radius: 4 };
  let middle = { x: 0, y: 0 };
  let last = -1;

  /** Cuts a picture into about `most` cells: middle and colour of each. */
  const cut = (source: CanvasImageSource, wide: number, tall: number, most: number) => {
    const cell = Math.sqrt((wide * tall) / most);
    const columns = Math.max(1, Math.floor(wide / cell));
    const rows = Math.max(1, Math.floor(tall / cell));
    const small = document.createElement("canvas");
    small.width = columns;
    small.height = rows;
    const sheet = small.getContext("2d", { willReadFrequently: true });
    if (!sheet) return null;
    sheet.imageSmoothingQuality = "high";
    sheet.drawImage(source, 0, 0, columns, rows);
    return { data: sheet.getImageData(0, 0, columns, rows).data, columns, rows, x: wide / columns, y: tall / rows };
  };

  return {
    resize(nextWidth, nextHeight, nextRatio, scene) {
      [width, height, ratio] = [nextWidth, nextHeight, nextRatio];
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      if (!scene) return;
      stop = scene.stop;
      middle = { x: scene.frame.x + scene.frame.width / 2, y: scene.frame.y + scene.frame.height / 2 };
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene.wall);

      const most = width < 760 ? CRUMBS_PHONE : CRUMBS_DESKTOP;
      const wall = cut(scene.wall, width, height, most);
      const face = cut(scene.face, scene.frame.width, scene.frame.height, most * 0.94);
      if (!wall || !face) return;
      count = wall.columns * wall.rows;
      wallCell = wall.x;
      faceCell = face.x;
      const seats = face.columns * face.rows;
      const random = dice();
      const order = Uint32Array.from({ length: seats }, (_, i) => i);
      for (let i = seats - 1; i > 0; i--) {
        const other = Math.floor(random() * (i + 1));
        [order[i], order[other]] = [order[other], order[i]];
      }
      count = Math.max(count, seats);
      const values = new Float32Array(count * FLOATS);
      for (let i = 0; i < count; i++) {
        const from = i % (wall.columns * wall.rows);
        const seat = order[i % seats];
        const [column, row] = [from % wall.columns, Math.floor(from / wall.columns)];
        const [across, down] = [seat % face.columns, Math.floor(seat / face.columns)];
        const tint = (data: Uint8ClampedArray, at: number) => [data[at * 4] / 255, data[at * 4 + 1] / 255, data[at * 4 + 2] / 255];
        values.set(
          [
            (column + 0.5) * wall.x, (row + 0.5) * wall.y, ...tint(wall.data, from),
            scene.frame.x + (across + 0.5) * face.x, scene.frame.y + (down + 0.5) * face.y, ...tint(face.data, seat),
            random(), random(), random(), random(),
          ],
          i * FLOATS,
        );
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
    },
    draw(at) {
      if (last >= 0 && last < BANG && at >= BANG) events.onBang();
      if (last >= 0 && last < WHOLE && at >= WHOLE) events.onWhole();
      last = at;
      // The hole starts as the full stop, then drifts to where the portrait will be.
      const drift = Math.min(1, Math.max(0, (at - 0.12) / 0.34));
      const ease = drift * drift * (3 - 2 * drift);
      const x = stop.x + (middle.x - stop.x) * ease;
      const y = stop.y + (middle.y - stop.y) * ease;
      const reach = Math.hypot(Math.max(stop.x, middle.x, width - Math.min(stop.x, middle.x)), Math.max(stop.y, middle.y, height - Math.min(stop.y, middle.y))) * 1.04;
      const past = at - BANG;
      const flash = past < 0 ? 0 : Math.min(1, past / 0.012) * Math.exp(-past * 38) * 0.32;

      gl.viewport(0, 0, canvas.width, canvas.height);
      for (const pass of [space, crumbs]) {
        gl.useProgram(pass.program);
        gl.uniform2f(pass.at("u_view"), width, height);
        gl.uniform2f(pass.at("u_hole"), x, y);
        gl.uniform1f(pass.at("u_at"), at);
        gl.uniform1f(pass.at("u_time"), at * TURNS);
        gl.uniform1f(pass.at("u_dot"), stop.radius);
        gl.uniform1f(pass.at("u_reach"), reach);
        gl.uniform1f(pass.at("u_ratio"), ratio);
      }
      gl.disable(gl.BLEND);
      gl.useProgram(space.program);
      gl.bindVertexArray(empty);
      gl.uniform3f(space.at("u_paper"), ...paper);
      gl.uniform1f(space.at("u_flash"), flash);
      gl.uniform1f(space.at("u_ring"), Math.min(1, Math.max(0, past / 0.1)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.useProgram(crumbs.program);
      gl.bindVertexArray(shape);
      gl.uniform1f(crumbs.at("u_wallCell"), wallCell);
      gl.uniform1f(crumbs.at("u_faceCell"), faceCell);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
