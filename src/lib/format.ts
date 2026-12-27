export const yearOf = (date: string | null | undefined) => (date ? date.slice(0, 4) : '');

/** Shrinks display type for long titles. Up to 16 characters keep the full size. */
export const titleFit = (title: string) => Math.max(0.5, Math.min(1, Math.sqrt(16 / title.length))).toFixed(2);

export const formatRuntime = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ') || '0m';
};

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric',
  });

export const formatDay = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`;

const languageNames = new Intl.DisplayNames(['en'], { type: 'language' });
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
// TMDB uses the obsolete "cn" code for Cantonese.
export const languageName = (code: string) => (code === 'cn' ? 'Cantonese' : languageNames.of(code) ?? code);
export const regionName = (code: string) => regionNames.of(code) ?? code;

export const isoDate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
