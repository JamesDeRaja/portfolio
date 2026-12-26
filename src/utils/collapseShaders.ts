/** Scroll positions, 0 to 1, at which each part of the scene begins or ends. */
export const EAT_FROM = 0.07;
export const EAT_FOR = 0.42;
/** How long one pixel takes to spiral in, as a share of the eating. */
export const FALL = 0.24;
export const BANG = 0.62;
export const GATHER = 0.69;
export const WHOLE = 0.92;

const shared = `#version 300 es
precision highp float;
uniform vec2 u_view, u_hole;
uniform float u_at, u_time, u_dot, u_reach, u_ratio;
const float EAT_FROM = ${EAT_FROM.toFixed(3)}, EAT_FOR = ${EAT_FOR.toFixed(3)}, FALL = ${FALL.toFixed(3)};
const float BANG = ${BANG.toFixed(3)}, GATHER = ${GATHER.toFixed(3)}, WHOLE = ${WHOLE.toFixed(3)};
// How much has been swallowed: 0 is nothing, 1 is the whole wall, a little more is the last crumbs.
float eating() { return max(0., (u_at - EAT_FROM) / EAT_FOR); }
float bite(float u) { return u_dot + (u_reach - u_dot) * pow(min(u, 1.), 1.7); }
float horizon() {
  float grown = u_dot + min(u_view.x, u_view.y) * .15 * smoothstep(0., .75, eating());
  return grown * (1. - smoothstep(BANG - .1, BANG - .035, u_at));
}
`;

export const spaceVertex = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;

/** The wall of work being bent and eaten, and the hole itself. */
export const spaceFragment = `${shared}
uniform sampler2D u_wall;
uniform vec3 u_paper;
uniform float u_flash, u_ring;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
void main() {
  vec2 at = vec2(gl_FragCoord.x, u_view.y * u_ratio - gl_FragCoord.y) / u_ratio;
  vec2 away = at - u_hole;
  float r = length(away);
  float angle = atan(away.y, away.x);
  float u = eating(), eaten = u > 0. ? bite(u) : 0., edge = horizon();
  float alive = smoothstep(0., .1, u) * (1. - smoothstep(BANG - .1, BANG - .04, u_at));
  vec3 paint = u_paper * mix(1., .25, smoothstep(.0, .8, u)) ;
  paint = mix(paint, u_paper, smoothstep(BANG, GATHER, u_at));

  // Light bends round the hole, so what is left of the wall is dragged and twisted.
  float grip = eaten / max(r, 1.);
  float source = r + eaten * .32 * grip * min(1., u * 6.);
  float twist = angle + .55 * grip * grip * min(1., u * 4.);
  if (u < 1. && source > eaten) {
    vec2 from = u_hole + vec2(cos(twist), sin(twist)) * source;
    vec2 uv = from / u_view;
    if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
      float rim = u > 0. ? smoothstep(eaten, eaten * 1.22 + 6., source) : 1.;
      vec3 wall = texture(u_wall, uv).rgb;
      float hot = (1. - rim) * alive;
      paint = mix(paint, wall * mix(1., .5 + .5 * rim, alive) + vec3(1., .42, .16) * hot * .55, 1.);
    }
  }

  // A disc of light, seen nearly edge on and bent over the top, the way the films do it.
  if (alive > 0.) {
    float near = max(edge, 1.);
    vec2 flat_ = vec2(away.x, away.y * 3.6 + away.x * .55);
    float disc = length(flat_) / near;
    float flow = noise(vec2(disc * 5. - u_time * .4, atan(flat_.y, flat_.x) * 3. + u_time * 2.4 - disc * 1.4)) * .7 + .45;
    float band = smoothstep(1.15, 1.5, disc) * (1. - smoothstep(1.7, 3.3, disc));
    float halo = exp(-abs(r / near - 1.16) * 9.) * 1.5 + exp(-max(0., r / near - 1.) * 1.9) * .4;
    vec3 heat = mix(vec3(1., .86, .56), vec3(1., .28, .3), smoothstep(1.2, 2.6, disc));
    heat = mix(heat, vec3(.6, .3, 1.), smoothstep(2.2, 3.3, disc));
    float side = 1. + .55 * sin(atan(flat_.y, flat_.x) + 2.4);
    paint *= mix(1., smoothstep(near * .96, near * 1.04, r), alive);
    paint += vec3(1., .66, .34) * halo * step(near, r) * alive * .7;
    float front = step(0., flat_.y);
    paint += heat * band * flow * side * alive * max(front, smoothstep(near * .98, near * 1.05, r)) * .8;
  } else if (u > 0. && u_at < BANG) paint *= .6;

  // Everything there was, in one trembling dot.
  float dot_ = smoothstep(BANG - .06, BANG - .035, u_at) * step(u_at, BANG);
  float beat = 1. + .15 * sin(u_time * 9.);
  float tight = mix(1., 2.4, smoothstep(BANG - .02, BANG, u_at));
  paint += dot_ * (vec3(1., .95, .85) * smoothstep(3.4 * tight, 1.4 * tight, r) + vec3(1., .5, .25) * exp(-r / (13. * tight)) * .8 * beat);

  // The bang: a soft glow and a ring that widen as the page is scrolled through them.
  float ring = abs(r - u_ring * u_reach * 1.5);
  paint += vec3(1., .72, .45) * exp(-ring / (18. + 90. * u_ring)) * max(0., 1. - u_ring) * step(.001, u_ring) * .6;
  paint += vec3(1., .78, .55) * u_flash * (.06 + 1.7 * exp(-r / (u_reach * .3)));
  color = vec4(paint, 1.);
}`;

export const crumbVertex = `${shared}
in vec2 a_wall;
in vec3 a_wallColor;
in vec2 a_face;
in vec3 a_faceColor;
in vec4 a_luck;
uniform float u_wallCell, u_faceCell;
out vec4 v_color;
void hide() { gl_Position = vec4(2., 2., 0., 1.); gl_PointSize = 0.; v_color = vec4(0.); }
void main() {
  float u = eating();
  vec2 at; vec3 color; float size; float alpha = 1.;
  if (u_at < BANG) {
    vec2 away = a_wall - u_hole;
    float far = length(away);
    float turn = pow(clamp((far - u_dot) / (u_reach - u_dot), 0., 1.), 1. / 1.7) + (a_luck.x - .5) * .035;
    float q = (u - turn) / FALL;
    if (q <= 0. || q >= 1. || u_at < EAT_FROM) { hide(); return; }
    // Slow to let go, then faster and faster round the drain, stretched along the way.
    float r = mix(far * .82, horizon() * .8, q * q * (1.6 - .6 * q));
    float angle = atan(away.y, away.x) - .5 * min(1., u * 4.) - (1.2 + 4.6 * a_luck.y) * q * q - u_time * .5 * q;
    float lift = sin(q * 3.1416) * (a_luck.z - .5) * 60.;
    at = u_hole + vec2(cos(angle), sin(angle)) * (r + lift);
    float hot = smoothstep(.25, .95, q);
    color = mix(a_wallColor, mix(vec3(1., .5, .2), vec3(1., .9, .7), a_luck.w), hot);
    size = u_wallCell * mix(1.25, .42, q) * (1. + .7 * a_luck.w * sin(q * 3.1416));
    alpha = smoothstep(0., .05, q) * (1. - smoothstep(.93, 1., q));
  } else {
    // Out in every direction, some of it straight past the viewer.
    float x = (u_at - BANG) / (GATHER + .06 - BANG);
    float burst = 1. - exp(-3.4 * x);
    float way = a_luck.x * 6.2832, up = a_luck.y * 2. - 1.;
    float wide = sqrt(1. - up * up);
    vec3 where = vec3(cos(way) * wide, sin(way) * wide, up) * (.2 + .75 * a_luck.z) * u_reach * .92 * burst;
    float swing = u_time * .12 + u_at * 5.;
    where.xy = mat2(cos(swing), sin(swing), -sin(swing), cos(swing)) * where.xy;
    where.xy += vec2(sin(u_time * .9 + a_luck.w * 40.), cos(u_time * .8 + a_luck.z * 40.)) * 9. * burst;
    float lens = u_reach * 1.15;
    float close = lens / max(lens - where.z, lens * .1);
    vec2 loose = u_hole + where.xy * close;

    float start = GATHER + a_luck.w * (WHOLE - GATHER) * .5;
    float k = clamp((u_at - start) / ((WHOLE - GATHER) * .5), 0., 1.);
    float home = k * k * (3. - 2. * k);
    vec2 aim = a_face - loose;
    vec2 bend = vec2(-aim.y, aim.x) * .34 * sin(home * 3.1416) * (a_luck.z > .5 ? 1. : -.6);
    at = mix(loose, a_face, home) + bend * (1. - home);
    vec3 blaze = mix(vec3(1., .82, .4), mix(vec3(1., .33, .4), vec3(.66, .4, 1.), smoothstep(.45, 1., a_luck.w)), smoothstep(.1, .6, a_luck.w));
    // Mostly the portrait's own colours already, with a little warmth left from the hole.
    blaze = mix(mix(vec3(1., .97, .9), blaze, smoothstep(0., .35, x)), a_faceColor, .5);
    color = mix(blaze, a_faceColor, smoothstep(.35, .95, home));
    size = mix(u_faceCell * (.7 + .5 * a_luck.w * a_luck.w) * close, u_faceCell * 1.06, home);
    size = min(size, 11.);
    alpha = mix(clamp(2.6 - close * .55, .25, 1.), 1., home) * smoothstep(0., .03, x);
  }
  vec2 clip = at / u_view * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
  gl_PointSize = max(1., size * u_ratio);
  v_color = vec4(color * alpha, alpha);
}`;

export const crumbFragment = `#version 300 es
precision mediump float;
in vec4 v_color;
out vec4 color;
void main() { color = v_color; }`;
