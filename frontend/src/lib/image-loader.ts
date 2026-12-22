/**
 * Image URLs for next/image. TMDB already serves every picture resized from a
 * CDN, so pointing at the right size there is faster than having our own
 * server download the original and re-encode it on the first visit. It also
 * shrinks what older entries stored: backdrops were saved as "original".
 *
 * Any other host (covers imported from a CSV) is used as is.
 */
const TMDB_IMAGE = /^(https:\/\/image\.tmdb\.org\/t\/p\/)(?:w\d+|original)(\/.+)$/;

// Keep in sync with imageSizes/deviceSizes in next.config.mjs
const SIZES = [92, 154, 185, 342, 500, 780, 1280];

export const sizedImage = (src: string, width: number): string => {
  const match = TMDB_IMAGE.exec(src);
  if (!match) return src;
  // Up to a fifth of upscaling is invisible and saves the next, twice as heavy, size
  const size = SIZES.find((s) => s * 1.2 >= width) ?? SIZES[SIZES.length - 1];
  return `${match[1]}w${size}${match[2]}`;
};

export default function imageLoader({ src, width }: { src: string; width: number }) {
  return sizedImage(src, width);
}
