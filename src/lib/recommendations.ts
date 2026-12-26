import type { LibraryEntry, Library } from '../store/library';
import { keyOf } from '../store/library';
import type { Title } from '../types/tmdb';

/** How strongly an entry says "more like this". Negative means "less like this". */
function affinity(e: LibraryEntry) {
  const rated = e.rating ? (e.rating - 5.5) / 1.5 : 0;
  return (e.favourite ? 3 : 0) + (e.watched && !e.rating ? 1 : 0) + rated;
}

const lastTouched = (e: LibraryEntry) => Math.max(e.favourite ?? 0, e.watched ?? 0);

/** The liked titles worth asking TMDB about, strongest and most recent first. */
export const seedsFrom = (library: Library, count: number) =>
  Object.values(library)
    .filter((e) => affinity(e) > 0)
    .sort((a, b) => affinity(b) - affinity(a) || lastTouched(b) - lastTouched(a))
    .slice(0, count);

interface Taste {
  genres: Map<number, number>;
  langs: Map<string, number>;
}

function tasteFrom(library: Library): Taste {
  const taste: Taste = { genres: new Map(), langs: new Map() };
  const entries = Object.values(library);
  const total = entries.reduce((sum, e) => sum + Math.abs(affinity(e)), 0) || 1;
  for (const e of entries) {
    const weight = affinity(e) / total;
    for (const g of e.genres) taste.genres.set(g, (taste.genres.get(g) ?? 0) + weight / e.genres.length);
    taste.langs.set(e.lang, (taste.langs.get(e.lang) ?? 0) + weight);
  }
  return taste;
}

function score(t: Title, taste: Taste, timesSuggested: number) {
  const genre = t.genres.reduce((sum, g) => sum + (taste.genres.get(g) ?? 0), 0);
  // Pull thinly-voted averages toward 6.5 so a 10.0 from three voters cannot win.
  const quality = (t.vote * t.votes + 6.5 * 200) / (t.votes + 200) / 10;
  return genre * 2 + (taste.langs.get(t.lang) ?? 0) * 0.3 + quality + (timesSuggested - 1) * 0.35;
}

/** Ranks candidates against the local library. Nothing about it leaves the device. */
export function rankForLibrary(candidates: Title[], library: Library): Title[] {
  const counts = new Map<string, { title: Title; times: number }>();
  for (const title of candidates) {
    const key = keyOf(title);
    if (library[key] || !title.poster) continue;
    counts.set(key, { title, times: (counts.get(key)?.times ?? 0) + 1 });
  }
  const taste = tasteFrom(library);
  return [...counts.values()]
    .map(({ title, times }) => ({ title, value: score(title, taste, times) }))
    .sort((a, b) => b.value - a.value)
    .map(({ title }) => title);
}
