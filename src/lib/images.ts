const BASE = 'https://image.tmdb.org/t/p';

export type ImageSize =
  | 'w45' | 'w92' | 'w154' | 'w185' | 'w300' | 'w342' | 'w500' | 'w780' | 'w1280' | 'h632';

export const imageUrl = (path: string, size: ImageSize) => `${BASE}/${size}${path}`;

const srcSet = (path: string, widths: number[]) =>
  widths.map((w) => `${BASE}/w${w}${path} ${w}w`).join(', ');

export const posterSrcSet = (path: string) => srcSet(path, [154, 185, 342, 500]);
export const backdropSrcSet = (path: string) => srcSet(path, [780, 1280]);

/** For decorative images: when one cannot load, leave the plain surface behind it. */
export const hideBroken = (e: { currentTarget: HTMLImageElement }) => {
  e.currentTarget.style.visibility = 'hidden';
};
