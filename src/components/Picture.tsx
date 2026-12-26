import type { ImgHTMLAttributes } from "react";
import { pictureSizes } from "../utils/pictureSizes";

interface PictureProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  /** How wide it is shown, so the browser fetches no more than it needs. */
  sizes: string;
}

/** A picture that loads in the size it is shown at. */
export default function Picture({ src, alt, sizes, ...rest }: PictureProps) {
  const srcSet = pictureSizes(src);
  // The sizes come first: set after the address, some browsers fetch the full picture as well.
  return <img sizes={srcSet && sizes} srcSet={srcSet} src={src} alt={alt} {...rest} />;
}
