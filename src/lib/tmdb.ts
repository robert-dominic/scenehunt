import type { MediaType, PersonDetail, RawDetail, RawListItem, Paged } from '../types/tmdb';
import { reportNetworkFailure } from '../store/connectivity';
import { settingsStore } from '../store/settings';

const API_KEY: string | undefined = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';

export type ErrorKind = 'offline' | 'not-found' | 'config' | 'server';

export class TmdbError extends Error {
  readonly kind: ErrorKind;
  constructor(kind: ErrorKind) {
    super(`TMDB request failed: ${kind}`);
    this.kind = kind;
  }
}

export type Params = Record<string, string | number | undefined>;

export function buildUrl(path: string, params: Params = {}) {
  const query = new URLSearchParams({
    api_key: API_KEY ?? '',
    language: settingsStore.get().language,
  });
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  return `${BASE_URL}${path}?${query}`;
}

export async function fetchJson<T>(url: string): Promise<T> {
  if (!API_KEY) throw new TmdbError('config');
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    reportNetworkFailure();
    throw new TmdbError('offline');
  }
  if (response.status === 404) throw new TmdbError('not-found');
  if (response.status === 401) throw new TmdbError('config');
  if (!response.ok) throw new TmdbError('server');
  return response.json() as Promise<T>;
}

/** Request descriptors. The URL doubles as the cache key. */
export interface Request<T> {
  url: string;
  /** Phantom field that carries the response type. */
  readonly _type?: T;
}
const request = <T,>(path: string, params?: Params): Request<T> => ({ url: buildUrl(path, params) });

export type ListRequest = (page: number) => Request<Paged<RawListItem>>;

export const trending = (type: MediaType | 'all', window: 'day' | 'week', page = 1) =>
  request<Paged<RawListItem>>(`/trending/${type}/${window}`, { page });

export const discover = (type: MediaType, params: Params, page = 1) =>
  request<Paged<RawListItem>>(`/discover/${type}`, { include_adult: 'false', ...params, page });

export type SearchKind = 'multi' | MediaType | 'person';

export const search = (kind: SearchKind, query: string, page = 1) =>
  request<Paged<RawListItem>>(`/search/${kind}`, { query, include_adult: 'false', page });

export const recommendationsFor = (type: MediaType, id: number) =>
  request<Paged<RawListItem>>(`/${type}/${id}/recommendations`);

export const titleDetail = (type: MediaType, id: number) =>
  request<RawDetail>(`/${type}/${id}`, {
    append_to_response:
      type === 'movie'
        ? 'credits,videos,recommendations,similar,watch/providers,release_dates'
        : 'aggregate_credits,videos,recommendations,similar,watch/providers,content_ratings',
    // Titles in other languages rarely have localised trailers, so accept English too.
    include_video_language: `${settingsStore.get().language.slice(0, 2)},en,null`,
  });

export const personDetail = (id: number) =>
  request<PersonDetail>(`/person/${id}`, { append_to_response: 'combined_credits' });
