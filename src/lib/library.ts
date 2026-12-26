import type { Library, LibraryEntry } from '../types/library';
import type { Title } from '../types/tmdb';
import { isRecord, num, parseTitle } from './parse';

export const keyOf = (t: Pick<Title, 'type' | 'id'>) => `${t.type}:${t.id}`;

const optional = (v: unknown) => num(v) || undefined;

export function parseLibrary(raw: unknown): Library {
  if (!isRecord(raw)) return {};
  const library: Library = {};
  for (const value of Object.values(raw)) {
    const title = parseTitle(value);
    if (!title || !isRecord(value)) continue;
    const rating = Math.round(num(value.rating));
    const entry: LibraryEntry = {
      ...title,
      favourite: optional(value.favourite),
      watchlist: optional(value.watchlist),
      watched: optional(value.watched),
      rating: rating >= 1 && rating <= 10 ? rating : undefined,
      runtime: typeof value.runtime === 'number' ? Math.max(0, num(value.runtime)) : undefined,
    };
    if (isKept(entry)) library[keyOf(entry)] = entry;
  }
  return library;
}

/** An entry with no marks left has no reason to stay. */
export const isKept = (e: LibraryEntry) => Boolean(e.favourite || e.watchlist || e.watched || e.rating);
