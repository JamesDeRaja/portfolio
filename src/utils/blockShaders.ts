/** Shaders for the opening: the wall, the letter blocks, the glow, and the final picture. */
const camera = `
uniform vec2 u_tilt;
uniform vec3 u_lens;
uniform vec3 u_kick;
mat3 view() {
  float cy = cos(u_tilt.x), sy = sin(u_tilt.x), cx = cos(u_tilt.y), sx = sin(u_tilt.y);
  return mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy) * mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
}
vec4 project(vec3 world) {
  vec3 seen = view() * world;
  float c = cos(u_kick.z), s = sin(u_kick.z);
  seen.xy = mat2(c, s, -s, c) * seen.xy + u_kick.xy;
  float depth = u_lens.z - seen.z;
  return vec4(seen.x / u_lens.x, seen.y / u_lens.y, depth * 1.01 - 2.0, depth);
}
uniform float u_dive;
uniform float u_reach;`;

const outputs = `
out vec3 v_local;
out vec3 v_world;
flat out vec3 v_half;
flat out vec4 v_turn;
flat out vec3 v_color;
flat out vec3 v_state;`;

const turn = `
vec3 rotate(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 join(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }`;

const hash = `
float hash(int n) {
  uint x = uint(n) * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return float((x >> 22u) ^ x) / 4294967295.0;
}`;

/** v_state is heat, a random number, and 1 for letter blocks or 0 for the wall. */
export const blockVertex = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec3 a_corner;
layout(location = 1) in vec4 a_place;
layout(location = 2) in vec4 a_turn;
layout(location = 3) in vec4 a_speed;
layout(location = 4) in vec4 a_look;
${camera}${outputs}${turn}${hash}
void main() {
  float size = a_speed.w;
  v_half = max(vec3(0.001), vec3(0.47, 0.47, a_look.w * 0.5) * size);
  v_local = a_corner * 2.0 * v_half;
  // Diving through: blocks tumble outwards and past the viewer.
  float luck = hash(gl_InstanceID);
  float gone = smoothstep(luck * 0.3, 0.62 + luck * 0.38, u_dive);
  gone *= gone;
  vec2 stray = vec2(hash(gl_InstanceID + 9001), hash(gl_InstanceID + 18013)) - 0.5;
  vec2 way = normalize(a_place.xy + stray * u_reach * 0.5 + 0.001);
  vec3 away = gone * vec3(way * u_reach * (0.3 + 0.5 * luck), u_lens.z * (1.02 + 0.4 * luck));
  float spin = gone * (4.0 + 9.0 * luck);
  v_turn = join(vec4(normalize(vec3(stray, 0.3)) * sin(spin), cos(spin)), a_turn);
  vec3 world = rotate(v_turn, v_local);
  // Fast blocks smear along their path, the way a camera would catch them.
  float fast = length(a_speed.xyz);
  if (fast > 1.0) {
    vec3 along = a_speed.xyz / fast;
    world += along * dot(world, along) * min(fast * 0.004, 1.8);
  }
  world += a_place.xyz + vec3(0.0, 0.0, a_look.w * 0.5) + away;
  v_world = world;
  v_color = a_look.rgb;
  v_state = vec3(a_place.w, luck, 1.0);
  gl_Position = project(world);
}`;

export const wallVertex = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec3 a_corner;
uniform ivec2 u_grid;
uniform sampler2D u_light;
uniform float u_time;
${camera}${outputs}${hash}
void main() {
  int id = gl_InstanceID;
  vec2 p = vec2(float(id % u_grid.x), -float(id / u_grid.x)) - vec2(u_grid - 1) * vec2(0.5, -0.5);
  float luck = hash(id);
  float wave = textureLod(u_light, vec2(p.x, -p.y) / vec2(u_grid) + 0.5, 0.0).a;
  float idle = sin(p.x * 0.09 + u_time * 0.7) * cos(p.y * 0.11 - u_time * 0.5);
  // The wall opens from the middle, block by block.
  float open = clamp((u_dive * 1.5 - length(p) / u_reach * 0.8 - luck * 0.14) / 0.32, 0.0, 1.0);
  open *= open;
  v_half = vec3(0.48, 0.48, 3.0) * (1.0 - open) + 0.0005;
  v_local = a_corner * 2.0 * v_half;
  v_turn = vec4(0.0, 0.0, 0.0, 1.0);
  vec3 world = v_local + vec3(p, -3.0 - luck * 0.7 + idle * 0.35 + wave * 1.5 - open * (14.0 + luck * 50.0));
  world.xy += normalize(p + 0.001) * open * 16.0;
  v_world = world;
  v_color = vec3(abs(wave));
  v_state = vec3(0.0, luck, 0.0);
  gl_Position = project(world);
}`;

export const blockFragment = `#version 300 es
precision highp float;
precision highp int;
in vec3 v_local;
in vec3 v_world;
flat in vec3 v_half;
flat in vec4 v_turn;
flat in vec3 v_color;
flat in vec3 v_state;
uniform sampler2D u_light;
uniform ivec2 u_grid;
uniform vec3 u_paper;
uniform vec3 u_eye;
uniform vec3 u_blast;
uniform float u_time;
out vec4 color;
${turn}
vec3 lightAt(vec2 at) { return texture(u_light, vec2(at.x, -at.y) / vec2(u_grid) + 0.5).rgb; }
/** A dark studio: a wide lamp overhead, a tall one to the side, and a bar that drifts by. */
float studio(vec3 r) {
  float top = smoothstep(0.35, 0.8, r.y) * 0.9;
  float side = smoothstep(0.16, 0.02, abs(r.x + 0.55)) * smoothstep(-0.5, 0.2, r.y) * 1.3;
  float bar = r.x * 0.8 + r.y * 0.45 - (mod(u_time * 0.34, 2.4) - 1.2);
  vec2 front = r.xy - vec2(-0.14, 0.2);
  return top + side + exp(-bar * bar * 90.0) * 1.5 + exp(-dot(front, front) * 26.0) * 0.55;
}
void main() {
  // Rounded edges: the normal bends as it nears the side of the block.
  float round_ = min(0.17, min(v_half.x, v_half.z) * 0.4);
  vec3 inner = v_half - round_;
  vec3 bent = v_local - clamp(v_local, -inner, inner);
  vec3 n = normalize(rotate(v_turn, normalize(bent)));
  // No two blocks sit quite straight, so each one catches the light in its own time.
  float luck = v_state.y;
  vec3 facet = normalize(n + vec3(fract(luck * 71.3) - 0.5, fract(luck * 37.7) - 0.5, 0.0) * 0.2);
  vec3 look = normalize(u_eye - v_world);
  vec3 bounce = reflect(-look, facet);
  float edge = pow(1.0 - max(0.0, dot(n, look)), 4.0);
  float key = max(0.0, dot(facet, normalize(vec3(-0.45, 0.7, 0.62))));
  float shine = studio(bounce);
  vec3 blast = u_blast - v_world;
  float flash = u_blast.z / (1.0 + dot(blast.xy, blast.xy) * 0.004);

  // Seams between blocks stay dark, which is what makes them read as solid.
  vec3 q = abs(v_local) / v_half;
  float second = q.x + q.y + q.z - max(q.x, max(q.y, q.z)) - min(q.x, min(q.y, q.z));
  float gap = 1.0 - smoothstep(0.66, 1.0, second) * 0.42;

  vec3 result;
  if (v_state.z > 0.5) {
    float heat = v_state.x;
    // Sides sink into shade where they meet the wall.
    float up = v_local.z / v_half.z * 0.5 + 0.5;
    float foot = mix(1.0, mix(0.22, 1.0, smoothstep(0.0, 0.9, up)), smoothstep(0.7, 1.4, v_half.z));
    vec3 base = v_color;
    result = base * (0.3 + key * 1.35) * gap * foot;
    result += (base * 0.5 + 0.12) * shine * (0.55 + edge * 1.6) * foot;
    float glow = min(heat, 1.0);
    result += (base * 1.5 + vec3(0.5) * glow * glow * glow) * glow * glow * (heat > 1.0 ? 3.5 : 1.0);
    result += base * flash * 0.25;
  } else {
    // The wall has almost no light of its own; what shows is spill from the letters.
    vec2 reachOut = n.xy * 4.0;
    vec3 spill = lightAt(v_world.xy + reachOut);
    float deep = smoothstep(-3.2, 0.4, v_world.z);
    vec3 stone = u_paper * (1.1 + luck * 1.3);
    float crest = min(v_color.x, 5.0);
    result = stone * (0.5 + key * 0.7 + shine * 0.55) * gap;
    result += spill * (0.15 + 0.3 * luck * luck + length(n.xy) * 0.45 + crest * 0.2);
    result += spill * shine * 0.4;
    result += (stone * 3.0 + spill) * crest * shine * 0.35;
    result += (spill + u_paper * 6.0) * flash * 0.5;
    result *= mix(0.16, 1.0, deep);
  }
  vec2 rim = abs(v_world.xy) / (vec2(u_grid) * 0.5);
  float lost = v_state.z > 0.5 ? 0.0 : smoothstep(0.62, 0.98, max(rim.x, rim.y));
  color = vec4(mix(result, u_paper, lost), 1.0);
}`;

export const screenVertex = `#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  v_uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

/** Halves the picture. The first pass keeps only what is bright enough to glow. */
export const shrinkFragment = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_picture;
uniform vec2 u_texel;
uniform float u_keep;
out vec4 color;
vec3 take(vec2 offset) {
  vec3 c = min(texture(u_picture, v_uv + offset * u_texel).rgb, vec3(12.0));
  float bright = max(c.r, max(c.g, c.b));
  return c * mix(1.0, smoothstep(u_keep * 0.6, u_keep * 1.6, bright), step(0.001, u_keep));
}
void main() {
  color = vec4((take(vec2(-1.0)) + take(vec2(1.0)) + take(vec2(-1.0, 1.0)) + take(vec2(1.0, -1.0))) * 0.25, 1.0);
}`;

export const growFragment = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_picture;
uniform vec2 u_texel;
out vec4 color;
void main() {
  vec3 sum = texture(u_picture, v_uv).rgb * 4.0;
  for (int i = 0; i < 4; i++) {
    vec2 way = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    sum += texture(u_picture, v_uv + way * u_texel * 1.4).rgb * 2.0;
    sum += texture(u_picture, v_uv + (way + way.yx * vec2(-1.0, 1.0)) * u_texel).rgb;
  }
  color = vec4(sum / 16.0, 1.0);
}`;

export const finalFragment = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_picture;
uniform sampler2D u_glow;
uniform vec4 u_ring;
uniform float u_aspect;
uniform float u_split;
uniform float u_white;
uniform float u_time;
uniform float u_open;
out vec4 color;
void main() {
  // The blast bends the picture in a ring that races outwards.
  vec2 away = (v_uv - u_ring.xy) * vec2(u_aspect, 1.0);
  float far = length(away) + 0.0001;
  float band = (far - u_ring.z) / 0.09;
  vec2 bend = away / far * exp(-band * band) * u_ring.w / vec2(u_aspect, 1.0);
  vec2 at = v_uv - bend;
  vec2 split = (at - 0.5) * u_split + bend * 0.35;
  vec3 c = vec3(texture(u_picture, at + split).r, texture(u_picture, at).g, texture(u_picture, at - split).b);
  vec3 glow = texture(u_glow, at).rgb;
  c += glow * 0.11;
  c *= 1.0 + u_white;
  // Bright colours roll off towards white instead of clipping flat.
  float peak = max(c.r, max(c.g, c.b));
  float soft = peak < 0.6 ? peak : 0.6 + 0.4 * (1.0 - exp(-(peak - 0.6) / 0.4));
  c *= soft / max(peak, 0.0001);
  c = mix(c, vec3(soft), smoothstep(1.1, 5.0, peak) * 0.75);
  c = pow(c, vec3(1.0 / 2.2));
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + u_time) * 43758.5453) - 0.5;
  // Once the wall is open, the page shows through the hole.
  float solid = mix(1.0, texture(u_picture, at).a, u_open);
  color = vec4(c + grain / 170.0 * solid, solid);
}`;
