import { smallPictures } from "../data/smallPictures";

const copyOf = (src: string, width: number) =>
  `/images/small/${src.split("/").slice(2).join("-").replace(/\.\w+$/, "")}-${width}.webp`;

/** Every size a picture comes in, for the browser to choose from. */
export function pictureSizes(src: string) {
  const known = smallPictures[src];
  if (!known) return undefined;
  return [...known.small.map((width) => `${copyOf(src, width)} ${width}w`), `${src} ${known.full}w`].join(", ");
}

/** The smallest copy at least this wide, for scenes that draw pictures themselves. */
export function pictureAtLeast(src: string, width: number) {
  const fits = smallPictures[src]?.small.find((small) => small >= width);
  return fits ? copyOf(src, fits) : src;
}
