/** Lights the block models: a small path tracer that walks rays through the grid of blocks. */
const trace = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler3D;
uniform usampler3D u_cells;
uniform vec4 u_palette[64];
uniform vec3 u_eye, u_right, u_up, u_ahead;
uniform vec2 u_view;
uniform float u_fov, u_floating;
uniform int u_frame;
out vec4 color;
const int N = ${SIZE};
uint seed;
float dice() { seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; return float((w >> 22u) ^ w) / 4294967296.; }
uint cell(ivec3 at) { return any(lessThan(at, ivec3(0))) || any(greaterThanEqual(at, ivec3(N))) ? 0u : texelFetch(u_cells, at, 0).r; }
struct Hit { float far; vec3 normal; vec4 paint; float groove; };
bool strike(vec3 from, vec3 way, out Hit hit) {
  vec3 inv = 1. / way;
  vec3 a = -from * inv, b = (vec3(N) - from) * inv;
  vec3 lo = min(a, b), hi = max(a, b);
  float t = max(max(lo.x, lo.y), max(lo.z, 0.)), end = min(hi.x, min(hi.y, hi.z));
  if (t >= end) return false;
  vec3 at = from + way * (t + 1e-3);
  ivec3 c = ivec3(floor(at)), dir = ivec3(sign(way));
  vec3 delta = abs(inv), next = (vec3(c) + max(vec3(dir), 0.) - from) * inv;
  vec3 side = vec3(equal(lo, vec3(t)));
  for (int i = 0; i < 220; i++) {
    uint id = cell(c);
    if (id != 0u) {
      vec3 n = -vec3(dir) * side;
      if (dot(n, n) < .5) n = -vec3(dir) * vec3(1, 0, 0);
      vec3 p = from + way * t, f = p - vec3(c) - .5;
      // Every block has a soft edge: a real one on the outside, a hairline against its neighbours.
      vec3 bend = vec3(0.); float groove = 1.;
      for (int k = 0; k < 3; k++) {
        if (abs(n[k]) > .5) continue;
        float edge = abs(f[k]) - .38;
        if (edge <= 0.) continue;
        ivec3 step_ = ivec3(0); step_[k] = f[k] > 0. ? 1 : -1;
        bool open = cell(c + step_) == 0u;
        bend[k] = sign(f[k]) * (edge / .12) * (open ? .8 : .26);
        if (!open) groove = min(groove, mix(1., .74, smoothstep(.45, 1., edge / .12)));
      }
      hit = Hit(t, normalize(n + bend), u_palette[id], groove);
      return true;
    }
    side = vec3(lessThanEqual(next, min(next.yzx, next.zxy)));
    if (side.x > 0.) side.yz = vec2(0.); else if (side.y > 0.) side.z = 0.;
    t = dot(next, side);
    if (t > end) return false;
    next += side * delta; c += ivec3(side) * dir;
  }
  return false;
}
const vec3 SUN = vec3(-.42, .78, .55);
vec3 sky(vec3 way) {
  vec3 base = mix(vec3(.42, .38, .56), vec3(1.02, 1.03, 1.1), smoothstep(-.3, .9, way.y));
  float key = smoothstep(.93, .975, dot(way, normalize(SUN)));
  float rim = smoothstep(.8, .95, dot(way, normalize(vec3(.75, .35, -.65))));
  return base * .62 + vec3(1., .93, .82) * key * 17. + vec3(.62, .6, 1.) * rim * 3.4;
}
vec3 around(vec3 n) {
  float z = dice() * 2. - 1., a = dice() * 6.28318, r = sqrt(max(0., 1. - z * z));
  return normalize(n + vec3(r * cos(a), r * sin(a), z) * .999);
}
vec3 light(vec3 from, vec3 way, Hit hit, int depth) {
  vec3 sum = vec3(0.), left = vec3(1.);
  for (int i = 0; i < 5; i++) {
    vec3 paint = hit.paint.rgb * hit.groove;
    // Seen directly, a glowing block keeps its colour; what it throws on others is stronger.
    sum += left * paint * hit.paint.a * (i == 0 ? min(1., 1.1 / max(hit.paint.a, .01)) * (.75 + .1 * hit.paint.a) : 1.);
    from += way * hit.far + hit.normal * 2e-3;
    float shine = .04 + .96 * pow(1. - max(0., dot(-way, hit.normal)), 5.);
    if (dice() < shine * .7 + .03) { way = normalize(reflect(way, hit.normal) + around(hit.normal) * .16); if (dot(way, hit.normal) < 0.) way = around(hit.normal); }
    else { left *= paint; way = around(hit.normal); }
    Hit next;
    if (!strike(from, way, next)) { sum += left * sky(way); break; }
    hit = next;
    if (i > 2) { float keep = max(left.r, max(left.g, left.b)); if (dice() > keep) break; left /= keep; }
  }
  return min(sum, vec3(9.));
}
void main() {
  seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(u_frame) * 26699u + 7u;
  dice(); dice();
  vec2 at = (gl_FragCoord.xy + vec2(dice(), dice()) - .5) / u_view * 2. - 1.;
  at.x *= u_view.x / u_view.y;
  vec3 way = normalize(u_ahead + (u_right * at.x + u_up * at.y) * u_fov);
  Hit hit;
  if (strike(u_eye, way, hit)) { color = vec4(light(u_eye, way, hit, 0), 1.); return; }
  color = vec4(0.);
  // What the model leaves on the card below it: a soft shadow, and any light it spills.
  float ground = -.02 - u_floating * 7.;
  float far = (ground - u_eye.y) / way.y;
  if (far < 0.) return;
  vec3 spot = u_eye + way * far;
  float fade = 1. - smoothstep(30., 52., length(spot.xz - vec2(36.)));
  if (fade <= 0.) return;
  vec3 up = around(vec3(0, 1, 0));
  if (strike(spot + vec3(0, 1e-3, 0), up, hit)) {
    vec3 spill = hit.paint.rgb * hit.paint.a * .1;
    color = vec4(spill * fade, (.62 - .3 * u_floating) * fade);
  }
}`;
const finish = `#version 300 es
precision highp float;
uniform sampler2D u_sum;
uniform float u_count;
out vec4 color;
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec4 sum = texelFetch(u_sum, ivec2(gl_FragCoord.xy), 0) / u_count;
  vec3 seen = film(sum.rgb / max(sum.a, 1e-4) * .92);
  float grey = dot(seen, vec3(.3, .59, .11));
  seen = max(vec3(0.), mix(vec3(grey), seen, 1.12));
  // The shadow runs out before the picture does.
  float alpha = sum.a * smoothstep(0., .04, gl_FragCoord.y / float(textureSize(u_sum, 0).y));
  color = vec4(pow(seen, vec3(1. / 2.2)) * alpha, alpha);
}`;

/** Points the camera so the whole model just fits the picture. */
function frame({ cells, camera: { yaw, pitch } }, wide) {
  const distance = 210;
  const back = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const up = [back[1] * right[2], back[2] * right[0] - back[0] * right[2], -back[1] * right[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let [center, fov] = [[36, 24, 36], 0.3];
  // Moving the camera changes the perspective a little, so settle on it in a few rounds.
  for (let round = 0; round < 6; round++) {
    const edge = [Infinity, -Infinity, Infinity, -Infinity];
    cells.forEach((cell, i) => {
      if (!cell) return;
      const at = [(i % SIZE) + 0.5 - center[0], (Math.floor(i / SIZE) % SIZE) + 0.5 - center[1], Math.floor(i / SIZE / SIZE) + 0.5 - center[2]];
      const depth = distance - dot(at, back);
      const [x, y] = [dot(at, right) / depth, dot(at, up) / depth];
      edge[0] = Math.min(edge[0], x); edge[1] = Math.max(edge[1], x); edge[2] = Math.min(edge[2], y); edge[3] = Math.max(edge[3], y);
    });
    const [x, y] = [((edge[0] + edge[1]) / 2) * distance, ((edge[2] + edge[3]) / 2) * distance];
    center = center.map((v, a) => v + right[a] * x + up[a] * y);
    fov = Math.max((edge[1] - edge[0]) / wide, edge[3] - edge[2]) * 1.07;
  }
  return { back, right, up, distance, fov, center };
}

function draw(model, width, height, samples) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, height];
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: true });
  if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("No float targets");
  gl.getExtension("EXT_float_blend");
  const build = (fragment) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }"], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return { program, at: (name) => gl.getUniformLocation(program, name) };
  };
  const [tracer, finisher] = [build(trace), build(finish)];
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8UI, SIZE, SIZE, SIZE);
  gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, SIZE, SIZE, SIZE, gl.RED_INTEGER, gl.UNSIGNED_BYTE, model.cells);
  const exact = (kind) => [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((name) => gl.texParameteri(kind, name, gl.NEAREST));
  exact(gl.TEXTURE_3D);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height);
  const sum = gl.getParameter(gl.TEXTURE_BINDING_2D);
  exact(gl.TEXTURE_2D);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sum, 0);
  gl.viewport(0, 0, width, height);
  const { back, right, up, center, distance, fov } = frame(model, width / height);
  gl.useProgram(tracer.program);
  gl.uniform1i(tracer.at("u_cells"), 0);
  gl.uniform4fv(tracer.at("u_palette"), new Float32Array(64 * 4).map((_, i) => model.palette[i >> 2]?.[i & 3] ?? 0));
  gl.uniform3fv(tracer.at("u_eye"), center.map((v, i) => v + back[i] * distance));
  gl.uniform3fv(tracer.at("u_ahead"), back.map((v) => -v));
  gl.uniform3fv(tracer.at("u_right"), right);
  gl.uniform3fv(tracer.at("u_up"), up);
  gl.uniform2f(tracer.at("u_view"), width, height);
  gl.uniform1f(tracer.at("u_fov"), fov / 2);
  gl.uniform1f(tracer.at("u_floating"), model.floating ? 1 : 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = 0; i < samples; i++) {
    gl.uniform1i(tracer.at("u_frame"), i);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (i % 8 === 7) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
  }
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(finisher.program);
  gl.uniform1i(finisher.at("u_sum"), 1);
  gl.uniform1f(finisher.at("u_count"), samples);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (gl.getError()) throw new Error("WebGL error while drawing");
  return canvas;
}
