/**
 * The Turbo colormap (Google, polynomial approximation): the same cool-to-hot
 * scale used by overdraw heatmaps. Input 0 = cheap, 1 = expensive.
 */
export function turbo(value: number): string {
  const x = Math.min(1, Math.max(0, value));
  const poly = (c: readonly number[]) =>
    c.reduceRight((sum, coefficient) => sum * x + coefficient, 0);
  const channel = (c: readonly number[]) =>
    Math.round(Math.min(1, Math.max(0, poly(c))) * 255);
  return `rgb(${channel(RED)} ${channel(GREEN)} ${channel(BLUE)})`;
}

const RED = [0.13572138, 4.6153926, -42.66032258, 132.13108234, -152.94239396, 59.28637943];
const GREEN = [0.09140261, 2.19418839, 4.84296658, -14.18503333, 4.27729857, 2.82956604];
const BLUE = [0.1066733, 12.64194608, -60.58204836, 110.36276771, -89.90310912, 27.34824973];

export const turboGlsl = `
vec3 turbo(float x) {
  x = clamp(x, 0.0, 1.0);
  vec4 v4 = vec4(1.0, x, x * x, x * x * x);
  vec2 v2 = v4.zw * v4.z;
  return clamp(vec3(
    dot(v4, vec4(${RED.slice(0, 4).join(", ")})) + dot(v2, vec2(${RED.slice(4).join(", ")})),
    dot(v4, vec4(${GREEN.slice(0, 4).join(", ")})) + dot(v2, vec2(${GREEN.slice(4).join(", ")})),
    dot(v4, vec4(${BLUE.slice(0, 4).join(", ")})) + dot(v2, vec2(${BLUE.slice(4).join(", ")}))
  ), 0.0, 1.0);
}`;
