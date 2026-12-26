import type { Library } from '../types/library';
import { genreName } from './genres';

export interface GenreStat {
  id: number;
  name: string;
  count: number;
}

export function libraryStats(library: Library) {
  const entries = Object.values(library);
  const watched = entries.filter((e) => e.watched);
  const ratings = entries.flatMap((e) => (e.rating ? [e.rating] : []));

  // Watched titles and favourites both say something about taste; count each once.
  const counts = new Map<number, number>();
  for (const e of entries) {
    if (!e.watched && !e.favourite) continue;
    for (const g of e.genres) counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  const genres: GenreStat[] = [...counts]
    .map(([id, count]) => ({ id, name: genreName(id) ?? 'Other', count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    minutes: watched.reduce((sum, e) => sum + (e.runtime ?? 0), 0),
    unknownRuntime: watched.filter((e) => !e.runtime).length,
    movies: watched.filter((e) => e.type === 'movie').length,
    shows: watched.filter((e) => e.type === 'tv').length,
    average: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
    rated: ratings.length,
    genres,
    ratings: Array.from({ length: 10 }, (_, i) => ratings.filter((r) => r === i + 1).length),
  };
}
