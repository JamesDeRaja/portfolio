/** Share of the screen, from the bottom, in which things take shape. */
const BAND = 0.24;
const THINNEST = 130;
const THICKEST = 230;
/** Rows over which pixels give way to the real thing, as a share of the band. */
const SOFT = 0.3;

export interface Zone {
  /** Everything above this line, in pixels from the top of the screen, is finished. */
  front: number;
  /** Height of the stretch below it in which things take shape. */
  band: number;
  /** Rows over which pixels give way to the real thing. */
  soft: number;
}

/** Where things take shape at this scroll position. */
export function formingZone(): Zone {
  const height = window.innerHeight;
  const remaining = document.documentElement.scrollHeight - height - window.scrollY;
  // The zone closes up as the page runs out, so the last things on it are always finished.
  const full = Math.min(THICKEST, Math.max(THINNEST, height * BAND));
  const band = Math.min(full, Math.max(0, remaining));
  return { front: height - band, band, soft: band * SOFT };
}

/** How one pixel moves on its way into place, shared by everything that forms. */
export const formingGlsl = `
uniform float u_front, u_band, u_soft;
// How settled a pixel is: where it belongs on the screen is all that decides it.
float settling(float slot, float luck) {
  float risen = 1. - (slot - u_front) / u_band;
  return clamp((risen - .32 * luck) / .58, 0., 1.);
}
float eased(float k) { return k * k * (3. - 2. * k); }
vec2 astray(vec2 luck, float near) { return vec2((luck.x - .5) * 64., 16. + 70. * luck.y) * (1. - near); }
// Hands over to the real thing, which fades in across the same few rows.
float handover(float slot, float k) { return smoothstep(0., .45, k) * smoothstep(u_front - 2., u_front + u_soft, slot); }
`;
