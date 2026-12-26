import type { Title } from '../types/tmdb';
import { createPersistentStore, useStore } from './createStore';
import { parseTitle } from '../lib/parse';

const MAX_VIEWS = 20;
const MAX_SEARCHES = 8;

const viewsStore = createPersistentStore<Title[]>('scenehunt:recent-views', (raw) =>
  Array.isArray(raw) ? raw.map(parseTitle).filter((t) => t !== null) : [],
);
const searchesStore = createPersistentStore<string[]>('scenehunt:recent-searches', (raw) =>
  Array.isArray(raw) ? raw.filter((s) => typeof s === 'string') : [],
);

export const useRecentViews = () => useStore(viewsStore);
export const useRecentSearches = () => useStore(searchesStore);

export const recordView = (title: Title) =>
  viewsStore.set((prev) =>
    [title, ...prev.filter((t) => t.id !== title.id || t.type !== title.type)].slice(0, MAX_VIEWS),
  );
export const recordSearch = (query: string) =>
  searchesStore.set((prev) =>
    [query, ...prev.filter((q) => q.toLowerCase() !== query.toLowerCase())].slice(0, MAX_SEARCHES),
  );
export const removeSearch = (query: string) =>
  searchesStore.set((prev) => prev.filter((q) => q !== query));

export const clearViews = () => viewsStore.set([]);
export const clearSearches = () => searchesStore.set([]);
