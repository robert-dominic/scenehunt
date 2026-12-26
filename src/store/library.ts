import type { MediaType, RawDetail, Title } from '../types/tmdb';
import { isRecord, num, parseLegacyFavourite, parseTitle } from '../lib/parse';
import { detailToTitle, totalRuntime } from '../lib/detail';
import { fetchJson, titleDetail } from '../lib/tmdb';
import { imageUrl } from '../lib/images';
import { LIBRARY_CACHE, LIBRARY_POSTER_SIZE } from '../lib/cacheNames';
import { onlineStore } from './connectivity';
import { createPersistentStore, useStore } from './createStore';
import { settingsStore } from './settings';
import { toast } from './toast';

export type Shelf = 'favourite' | 'watchlist' | 'watched';

export interface LibraryEntry extends Title {
  /** Timestamps of when the title joined each shelf. */
  favourite?: number;
  watchlist?: number;
  watched?: number;
  /** Personal rating, 1 to 10. */
  rating?: number;
  /** Total minutes. Absent until details have been fetched. */
  runtime?: number;
}

export type Library = Record<string, LibraryEntry>;

export const keyOf = (t: { type: MediaType; id: number }) => `${t.type}:${t.id}`;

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

const isKept = (e: LibraryEntry) => Boolean(e.favourite || e.watchlist || e.watched || e.rating);

const libraryStore = createPersistentStore('scenehunt:library', parseLibrary, () =>
  toast('Your browser storage is full, so this change was not saved.', { tone: 'error' }),
);

export const useLibrary = () => useStore(libraryStore);
export const getLibrary = libraryStore.get;

/** One-time move from the original "favorites" key used before v1. */
function migrateLegacyFavourites() {
  const saved = localStorage.getItem('favorites');
  if (!saved) return;
  try {
    const list: unknown = JSON.parse(saved);
    if (Array.isArray(list)) {
      const now = Date.now();
      const migrated: Library = {};
      list.forEach((raw, i) => {
        const title = parseLegacyFavourite(raw);
        // The old list was newest first, so keep that order.
        if (title) migrated[keyOf(title)] = { ...title, favourite: now - i };
      });
      libraryStore.set((prev) => ({ ...migrated, ...prev }));
    }
    localStorage.removeItem('favorites');
  } catch {
    // Unreadable data is left in place rather than destroyed.
  }
}

function patch(title: Title, change: Partial<LibraryEntry>) {
  libraryStore.set((prev) => {
    const key = keyOf(title);
    const next = { ...prev };
    const entry = { ...title, ...prev[key], ...change };
    if (isKept(entry)) next[key] = entry;
    else delete next[key];
    return next;
  });
  void syncOffline();
}

const LABEL: Record<Shelf, string> = {
  favourite: 'favourites',
  watchlist: 'watchlist',
  watched: 'watched',
};

const restore = (title: Title, before: LibraryEntry | undefined) => ({
  label: 'Undo',
  run: () =>
    patch(title, {
      favourite: before?.favourite, watchlist: before?.watchlist,
      watched: before?.watched, rating: before?.rating,
    }),
});

export function toggleShelf(title: Title, shelf: Shelf) {
  const before = libraryStore.get()[keyOf(title)];
  const action = restore(title, before);
  if (before?.[shelf]) {
    patch(title, { [shelf]: undefined });
    toast(`Removed from ${LABEL[shelf]}`, { action });
    return;
  }
  // Something you have seen no longer belongs on the to-watch list.
  const moved = shelf === 'watched' && before?.watchlist;
  patch(title, { [shelf]: Date.now(), ...(moved && { watchlist: undefined }) });
  toast(moved ? 'Marked as watched and taken off your watchlist' : `Added to ${LABEL[shelf]}`, { action });
}

export function rate(title: Title, rating: number | undefined) {
  const before = libraryStore.get()[keyOf(title)];
  const action = restore(title, before);
  if (rating === undefined) {
    patch(title, { rating });
    toast('Rating removed', { action });
    return;
  }
  patch(title, { rating, watched: before?.watched ?? Date.now(), watchlist: undefined });
  toast(before?.watched ? `Rated ${rating}/10` : `Rated ${rating}/10 and marked as watched`, { action });
}

export function importLibrary(incoming: Library, mode: 'merge' | 'replace') {
  libraryStore.set((prev) => {
    if (mode === 'replace') return incoming;
    const merged = { ...prev };
    for (const [key, entry] of Object.entries(incoming)) {
      const mine = prev[key];
      // Your own marks win; the file only fills in what is missing.
      merged[key] = mine
        ? {
            ...entry, ...mine,
            favourite: mine.favourite ?? entry.favourite,
            watchlist: mine.watchlist ?? entry.watchlist,
            watched: mine.watched ?? entry.watched,
            rating: mine.rating ?? entry.rating,
            runtime: mine.runtime ?? entry.runtime,
          }
        : entry;
    }
    return merged;
  });
  void syncOffline();
}

export function clearLibrary() {
  libraryStore.set({});
  void syncOffline();
}

let syncing = false;
let syncAgain = false;

/**
 * Keeps an offline copy of every library title (details + poster) in its own
 * cache, fills in runtimes, and drops copies of titles that have been removed.
 */
export async function syncOffline() {
  if (syncing) {
    syncAgain = true;
    return;
  }
  syncing = true;
  try {
    do {
      syncAgain = false;
      await syncOnce();
    } while (syncAgain);
  } catch {
    // Offline or storage denied: the next change or reconnect tries again.
  } finally {
    syncing = false;
  }
}

async function syncOnce() {
  const cache = 'caches' in window ? await caches.open(LIBRARY_CACHE) : null;
  const entries = Object.values(libraryStore.get());
  const wanted = new Set<string>();

  for (const entry of entries) {
    if (entry.poster) wanted.add(imageUrl(entry.poster, LIBRARY_POSTER_SIZE));
    wanted.add(titleDetail(entry.type, entry.id).url);
  }

  const have = new Set((await cache?.keys())?.map((r) => r.url));
  for (const url of have) if (!wanted.has(url)) await cache?.delete(url);
  if (!onlineStore.get()) return;

  const pending = entries.filter(
    (e) =>
      e.runtime === undefined ||
      (cache &&
        (!have.has(titleDetail(e.type, e.id).url) ||
          (e.poster && !have.has(imageUrl(e.poster, LIBRARY_POSTER_SIZE))))),
  );
  const worker = async () => {
    for (let entry = pending.shift(); entry; entry = pending.shift()) await storeOffline(entry, cache);
  };
  await Promise.all([worker(), worker(), worker()]);
}

async function storeOffline(entry: LibraryEntry, cache: Cache | null) {
  const { url } = titleDetail(entry.type, entry.id);
  try {
    const detail = await fetchJson<RawDetail>(url);
    await cache?.put(url, new Response(JSON.stringify(detail), { headers: { 'Content-Type': 'application/json' } }));
    if (entry.poster) await cache?.add(imageUrl(entry.poster, LIBRARY_POSTER_SIZE));
    libraryStore.set((prev) => {
      const current = prev[keyOf(entry)];
      if (!current) return prev;
      const fresh = { ...detailToTitle(detail, entry.type), runtime: totalRuntime(detail, entry.type) };
      return { ...prev, [keyOf(entry)]: { ...current, ...fresh } };
    });
  } catch {
    // One missing title must not stop the rest.
  }
}

export function initLibrary() {
  migrateLegacyFavourites();
  void syncOffline();
  // A new title language needs new offline copies.
  settingsStore.subscribe(() => void syncOffline());
  onlineStore.subscribe(() => { if (onlineStore.get()) void syncOffline(); });
}
