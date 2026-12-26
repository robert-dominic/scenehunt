import type { Paged, RawListItem } from '../types/tmdb';
import { fetchJson, TmdbError, type ListRequest } from './tmdb';

export interface Entry<T> {
  data?: T;
  error?: TmdbError;
  fetching: boolean;
  updatedAt: number;
}

export interface PagedData {
  items: RawListItem[];
  page: number;
  totalPages: number;
  total: number;
}

const STALE_AFTER = 10 * 60 * 1000;
const MAX_ENTRIES = 150;
const IDLE: Entry<never> = { fetching: false, updatedAt: 0 };

const entries = new Map<string, Entry<unknown>>();
const listeners = new Map<string, Set<() => void>>();

export const readEntry = <T,>(key: string) => (entries.get(key) ?? IDLE) as Entry<T>;

function write(key: string, entry: Entry<unknown>) {
  entries.delete(key);
  entries.set(key, entry);
  // Oldest entries go first, unless a mounted component is still using them.
  for (const old of entries.keys()) {
    if (entries.size <= MAX_ENTRIES) break;
    if (!listeners.get(old)?.size) entries.delete(old);
  }
  listeners.get(key)?.forEach((fn) => fn());
}

export function subscribeEntry(key: string, fn: () => void) {
  const set = listeners.get(key) ?? new Set();
  listeners.set(key, set.add(fn));
  return () => {
    set.delete(fn);
    if (!set.size) listeners.delete(key);
  };
}

async function run<T>(key: string, load: () => Promise<T>) {
  const before = readEntry<T>(key);
  if (before.fetching) return;
  write(key, { ...before, error: undefined, fetching: true });
  try {
    write(key, { data: await load(), fetching: false, updatedAt: Date.now() });
  } catch (cause) {
    const error = cause instanceof TmdbError ? cause : new TmdbError('server');
    write(key, { ...before, error, fetching: false });
  }
}

const isFresh = (entry: Entry<unknown>) => entry.data !== undefined && Date.now() - entry.updatedAt < STALE_AFTER;

export function ensure(url: string, force = false) {
  if (force || !isFresh(readEntry(url))) void run(url, () => fetchJson(url));
}

const merge = (prev: RawListItem[], next: RawListItem[]) => {
  // TMDB lists shift between requests, so the same title can appear on two pages.
  const id = (r: RawListItem) => `${r.media_type ?? ''}${r.id}`;
  const seen = new Set(prev.map(id));
  return [...prev, ...next.filter((r) => !seen.has(id(r)))];
};

export function ensureFirstPage(key: string, list: ListRequest, force = false) {
  const entry = readEntry<PagedData>(key);
  // A long list is never refetched behind the reader's back: it would lose their place.
  if (!force && entry.data) return;
  void loadPage(key, list, 1);
}

export function loadNextPage(key: string, list: ListRequest) {
  const { data } = readEntry<PagedData>(key);
  if (data && data.page < data.totalPages) void loadPage(key, list, data.page + 1);
}

const loadPage = (key: string, list: ListRequest, page: number) =>
  run<PagedData>(key, async () => {
    const res = await fetchJson<Paged<RawListItem>>(list(page).url);
    const prev = page > 1 ? readEntry<PagedData>(key).data?.items ?? [] : [];
    return {
      items: merge(prev, res.results),
      page,
      totalPages: Math.min(res.total_pages, 500), // TMDB rejects pages past 500.
      total: res.total_results,
    };
  });
