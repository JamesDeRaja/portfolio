import { createBlockPhysics, STRIDE, type Exit, type Rgb } from "./blockPhysics";
import {
  blockFragment, blockVertex, finalFragment, growFragment, screenVertex, shrinkFragment, wallVertex,
} from "./blockShaders";
import { rasterizeWords, type WordArea } from "./blockWords";
import { layWall, projector, REST_LENGTH, sway } from "./wallLayout";

const GLOW_LEVELS = 5;

export interface StageWords {
  lines: string[];
  blocks: [string, string];
  exit: Exit;
}

export interface StageEvents {
  onBurst?: (power: number) => void;
  onLand?: (letter: number, last: boolean) => void;
  /** The wall starts to open. */
  onCrack?: () => void;
  /** The wall has closed again, with the words back on it. */
  onClose?: () => void;
}

type Point = [number, number];

export interface BlockStage {
  /** Fits the wall to the canvas. `bottom` is the share of the height free for words. */
  resize: (bottom: number, ratio: number) => void;
  /** Takes the words apart and builds new ones. A clip-space point smashes them from there. */
  show: (words: StageWords, from?: Point, power?: number) => void;
  /** Pulls every block into a spinning ball at a point, until `show` or `letGo`. */
  hold: (position: Point) => void;
  letGo: () => void;
  point: (position: Point | null) => void;
  /** Flies through the wall: 0 is in front of it, 1 is through the hole and out. */
  dive: (amount: number) => void;
  /** Puts the current words straight into place. */
  settle: () => void;
  /** Six numbers a block, for the settled words: screen place and size in pixels, then colour from 0 to 1. */
  places: () => Float32Array;
  /** Strikes the finished words, so they flare and a wave runs out through the wall. */
  strike: () => void;
  draw: (elapsed: number) => void;
  dispose: () => void;
}

const toLinear = (hex: string): Rgb => {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255].map((part) => (part / 255) ** 2.2) as Rgb;
};

function cube(): Float32Array {
  const values: number[] = [];
  for (const axis of [0, 1, 2])
    for (const side of [-1, 1])
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const corner = [0, 0, 0];
        corner[axis] = side * 0.5;
        corner[(axis + 1) % 3] = (u - 0.5) * side;
        corner[(axis + 2) % 3] = v - 0.5;
        values.push(...corner);
      }
  return new Float32Array(values);
}

interface Target {
  frame: WebGLFramebuffer | null;
  texture: WebGLTexture | null;
  width: number;
  height: number;
}

export function createBlockStage(
  canvas: HTMLCanvasElement, first: StageWords, paper: string, events: StageEvents = {},
): BlockStage | null {
  const context = canvas.getContext("webgl2", { antialias: false, alpha: true, depth: false, powerPreference: "high-performance" });
  if (!context) return null;
  const gl = context;
  // Light brighter than white is what makes the glow look like glow.
  const deep = Boolean(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
  const format = deep ? gl.RGBA16F : gl.RGBA8;
  const kind = deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

  const build = (vertex: string, fragment: string) => {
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
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn("Block stage:", gl.getProgramInfoLog(program));
      return null;
    }
    const places = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
      return places.get(name) ?? null;
    };
    return { program, at };
  };
  const wallPass = build(wallVertex, blockFragment);
  const blockPass = build(blockVertex, blockFragment);
  const shrinkPass = build(screenVertex, shrinkFragment);
  const growPass = build(screenVertex, growFragment);
  const finalPass = build(screenVertex, finalFragment);
  if (!wallPass || !blockPass || !shrinkPass || !growPass || !finalPass) return null;

  // What the picture is doing in answer to the blocks: shake, glare, a ring, slow motion.
  const feel = { shake: 0, split: 0, white: 0, zoom: 0, zoomSpeed: 0, slow: 1, ring: 9, ringForce: 0, ringX: 0.5, ringY: 0.5 };
  let blast: Rgb = [0, 0, 0];

  const physics = createBlockPhysics({
    burst(x, y, power) {
      feel.shake = Math.min(1.3, 0.75 * power);
      feel.split = 0.014 * power;
      feel.white = 0.3 * power;
      feel.zoomSpeed = 1.5 * power;
      feel.slow = 0.16;
      feel.ring = 0;
      feel.ringForce = 0.05 * power;
      feel.ringX = x / half[0] / 2 + 0.5;
      feel.ringY = y / half[1] / 2 + 0.5;
      blast = [x, y, 1.6 * power];
      events.onBurst?.(power);
    },
    land(letter, last) {
      feel.shake = Math.max(feel.shake, last ? 0.62 : 0.34);
      feel.zoomSpeed -= last ? 0.85 : 0.3;
      if (last) {
        feel.split = 0.006;
        feel.white = 0.22;
      }
      events.onLand?.(letter, last);
    },
  });

  const corners = gl.createBuffer();
  const instances = gl.createBuffer();
  const wallShape = gl.createVertexArray();
  const blockShape = gl.createVertexArray();
  const screenShape = gl.createVertexArray();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, cube(), gl.STATIC_DRAW);
  for (const shape of [wallShape, blockShape]) {
    gl.bindVertexArray(shape);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  gl.bufferData(gl.ARRAY_BUFFER, physics.instances.byteLength, gl.DYNAMIC_DRAW);
  for (let slot = 1; slot <= 4; slot++) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, STRIDE * 4, (slot - 1) * 16);
    gl.vertexAttribDivisor(slot, 1);
  }
  gl.enable(gl.CULL_FACE);

  const newTexture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    return texture;
  };
  const light = newTexture();
  const picture: Target = { frame: gl.createFramebuffer(), texture: newTexture(), width: 0, height: 0 };
  const glow: Target[] = Array.from({ length: GLOW_LEVELS }, () => ({
    frame: gl.createFramebuffer(), texture: newTexture(), width: 0, height: 0,
  }));
  const sharpFrame = gl.createFramebuffer();
  const sharpColor = gl.createRenderbuffer();
  const sharpDepth = gl.createRenderbuffer();
  const sizeTarget = (target: Target, width: number, height: number) => {
    target.width = width;
    target.height = height;
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, width, height, 0, gl.RGBA, kind, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  };

  const paperColor = toLinear(paper);
  let area: WordArea = { columns: 0, rows: 0, top: 0, bottom: 0 };
  let half: Point = [1, 1];
  let lens = 1;
  let words = first;
  let time = 0;
  let dive = 0;
  let deepest = 0;
  let previous: Point | null = null;
  const tilt = { x: 0, y: 0, targetX: 0, targetY: 0 };

  const colors = (): [Rgb, Rgb] => [toLinear(words.blocks[0]), toLinear(words.blocks[1])];
  const settle = () => {
    physics.place(rasterizeWords(words.lines, area), colors());
    Object.assign(feel, { shake: 0, split: 0, white: 0, zoom: 0, zoomSpeed: 0, slow: 1, ringForce: 0 });
    blast = [0, 0, 0];
  };
  const toWall = ([x, y]: Point): Point => [x * half[0], y * half[1]];

  const setCamera = (pass: NonNullable<ReturnType<typeof build>>, tiltX: number, tiltY: number, kick: Rgb, zoom: number) => {
    gl.useProgram(pass.program);
    gl.uniform2f(pass.at("u_tilt"), tiltX, tiltY);
    gl.uniform3f(pass.at("u_lens"), (half[0] / lens) * zoom, (half[1] / lens) * zoom, lens);
    gl.uniform3f(pass.at("u_kick"), ...kick);
    gl.uniform2i(pass.at("u_grid"), area.columns, area.rows);
    gl.uniform3f(pass.at("u_paper"), ...paperColor);
    gl.uniform3f(pass.at("u_blast"), ...blast);
    gl.uniform1f(pass.at("u_time"), time);
    gl.uniform1f(pass.at("u_dive"), dive);
    gl.uniform1f(pass.at("u_reach"), Math.hypot(area.columns, area.rows) / 2);
    // Where the viewer is, once the tilt is undone.
    const [cy, sy, cx, sx] = [Math.cos(tiltX), Math.sin(tiltX), Math.cos(tiltY), Math.sin(tiltY)];
    gl.uniform3f(pass.at("u_eye"), -sy * lens, sx * cy * lens, cx * cy * lens);
  };
  const paintScreen = (pass: NonNullable<ReturnType<typeof build>>, from: Target, to: Target | null, blend = false) => {
    gl.useProgram(pass.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.frame : null);
    gl.viewport(0, 0, to ? to.width : canvas.width, to ? to.height : canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    gl.uniform2f(pass.at("u_texel"), 1 / from.width, 1 / from.height);
    if (blend) gl.enable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (blend) gl.disable(gl.BLEND);
  };
  gl.blendFunc(gl.ONE, gl.ONE);

  return {
    resize(bottom, ratio) {
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (picture.width !== width || picture.height !== height) {
        canvas.width = width;
        canvas.height = height;
        const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
        gl.bindRenderbuffer(gl.RENDERBUFFER, sharpColor);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
        gl.bindRenderbuffer(gl.RENDERBUFFER, sharpDepth);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, width, height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sharpFrame);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, sharpColor);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, sharpDepth);
        sizeTarget(picture, width, height);
        glow.forEach((level, i) => sizeTarget(level, Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
      }
      const aspect = width / height;
      const laid = layWall(aspect, bottom);
      const next = laid.area;
      if (next.columns === area.columns && next.rows === area.rows && next.top === area.top && next.bottom === area.bottom) return;
      area = next;
      ({ half, lens } = laid);
      physics.setArea(area, Math.hypot(area.columns, area.rows) / 2, lens);
      settle();
    },
    show(next, from, power = 1) {
      words = next;
      const [x, y] = from ? toWall(from) : [0, ((area.rows - area.top - area.bottom) / 2)];
      physics.show(rasterizeWords(next.lines, area), colors(), from ? "burst" : next.exit, x, y, power);
    },
    hold(position) {
      physics.hold(...toWall(position));
    },
    letGo: () => physics.drop(),
    point(position) {
      tilt.targetX = position ? position[0] * 0.16 : 0;
      tilt.targetY = position ? -position[1] * 0.12 : 0;
      const at = position && toWall(position);
      if (at && previous) physics.brush(at[0], at[1], at[0] - previous[0], at[1] - previous[1]);
      previous = at;
    },
    dive(amount) {
      // The first crack hits like a blow.
      if (amount > 0.1 && deepest <= 0.1) {
        feel.shake = Math.max(feel.shake, 0.7);
        feel.split = 0.012;
        feel.white = 0.25;
        blast = [0, 0, 1.2];
        events.onCrack?.();
      }
      // And closing it again seals with a thud.
      if (amount < 0.03 && deepest >= 0.03) {
        physics.thump();
        feel.shake = Math.max(feel.shake, 0.75);
        feel.zoomSpeed -= 1;
        feel.white = 0.25;
        events.onClose?.();
      }
      deepest = amount;
      dive = amount;
    },
    settle,
    places() {
      const count = physics.step(0);
      const place = projector({ area, half, lens }, canvas.clientWidth, canvas.clientHeight);
      const found = new Float32Array(count * 6);
      for (let i = 0; i < count; i++) {
        const [x, y, z] = physics.instances.subarray(i * STRIDE);
        found.set(place(x, y, z + REST_LENGTH), i * 6);
        for (let part = 0; part < 3; part++) found[i * 6 + 3 + part] = physics.instances[i * STRIDE + 12 + part] ** (1 / 2.2);
      }
      return found;
    },
    strike() {
      physics.thump();
      feel.shake = 0.7;
      feel.split = 0.008;
      feel.zoomSpeed = 1.2;
      feel.ring = 0;
      feel.ringForce = 0.035;
      [feel.ringX, feel.ringY] = [0.5, 0.6];
      blast = [0, half[1] * 0.2, 1.1];
    },
    draw(elapsed) {
      time += elapsed;
      const count = physics.step(elapsed * feel.slow);
      feel.slow += (1 - feel.slow) * (1 - Math.exp(-elapsed * 5.5));
      feel.shake *= Math.exp(-elapsed * 5);
      feel.split *= Math.exp(-elapsed * 5);
      feel.white *= Math.exp(-elapsed * 9);
      blast[2] *= Math.exp(-elapsed * 5);
      feel.ring += elapsed * 1.5;
      feel.ringForce *= Math.exp(-elapsed * 3.2);
      feel.zoomSpeed = (feel.zoomSpeed - feel.zoom * 170 * elapsed) * Math.exp(-elapsed * 11);
      feel.zoom += feel.zoomSpeed * elapsed;
      const ease = 1 - Math.exp(-elapsed * 6);
      tilt.x += (tilt.targetX - tilt.x) * ease;
      tilt.y += (tilt.targetY - tilt.y) * ease;
      const shake = feel.shake * feel.shake;
      const noise = (seed: number) => Math.sin(time * 61 + seed) * 0.6 + Math.sin(time * 97 + seed * 2.3) * 0.4;
      const kick: Rgb = [noise(1) * shake * half[1] * 0.045, noise(4) * shake * half[1] * 0.045, noise(7) * shake * 0.02];
      const [swayX, swayY] = sway(time);
      const [tiltX, tiltY] = [tilt.x + swayX, tilt.y + swayY];
      const zoom = (1 - feel.zoom) * (1 - dive * 0.35);

      const [gridX, gridY] = physics.wallSize;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, light);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, gridX, gridY, 0, gl.RGBA, gl.FLOAT, physics.wall);
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, physics.instances, 0, count * STRIDE);

      gl.bindFramebuffer(gl.FRAMEBUFFER, sharpFrame);
      gl.viewport(0, 0, picture.width, picture.height);
      gl.enable(gl.DEPTH_TEST);
      const open = Math.min(1, dive * 14);
      const [r, g, b] = paperColor.map((part) => part * (1 - open));
      gl.clearColor(r, g, b, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      setCamera(blockPass, tiltX, tiltY, kick, zoom);
      gl.uniform1i(blockPass.at("u_light"), 1);
      gl.bindVertexArray(blockShape);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
      setCamera(wallPass, tiltX, tiltY, kick, zoom);
      gl.uniform1i(wallPass.at("u_light"), 1);
      gl.bindVertexArray(wallShape);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, area.columns * area.rows);
      gl.disable(gl.DEPTH_TEST);

      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sharpFrame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, picture.frame);
      gl.blitFramebuffer(
        0, 0, picture.width, picture.height, 0, 0, picture.width, picture.height, gl.COLOR_BUFFER_BIT, gl.NEAREST,
      );
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);

      gl.bindVertexArray(screenShape);
      glow.forEach((level, i) => {
        gl.useProgram(shrinkPass.program);
        gl.uniform1f(shrinkPass.at("u_keep"), i ? 0 : deep ? 1.1 : 0.7);
        paintScreen(shrinkPass, i ? glow[i - 1] : picture, level);
      });
      for (let i = GLOW_LEVELS - 1; i > 0; i--) paintScreen(growPass, glow[i], glow[i - 1], true);

      gl.useProgram(finalPass.program);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, glow[0].texture);
      gl.uniform1i(finalPass.at("u_glow"), 1);
      gl.uniform4f(finalPass.at("u_ring"), feel.ringX, feel.ringY, feel.ring, feel.ringForce);
      gl.uniform1f(finalPass.at("u_aspect"), picture.width / picture.height);
      gl.uniform1f(finalPass.at("u_split"), feel.split);
      gl.uniform1f(finalPass.at("u_white"), feel.white);
      gl.uniform1f(finalPass.at("u_open"), open);
      gl.uniform1f(finalPass.at("u_time"), time % 10);
      paintScreen(finalPass, picture, null);
    },
    dispose() {
      for (const pass of [wallPass, blockPass, shrinkPass, growPass, finalPass]) gl.deleteProgram(pass.program);
      for (const target of [picture, ...glow]) {
        gl.deleteTexture(target.texture);
        gl.deleteFramebuffer(target.frame);
      }
      gl.deleteTexture(light);
      gl.deleteFramebuffer(sharpFrame);
      gl.deleteRenderbuffer(sharpColor);
      gl.deleteRenderbuffer(sharpDepth);
      gl.deleteBuffer(corners);
      gl.deleteBuffer(instances);
      for (const shape of [wallShape, blockShape, screenShape]) gl.deleteVertexArray(shape);
    },
  };
}
