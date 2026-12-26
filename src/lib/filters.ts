import type { MediaType, Title } from '../types/tmdb';
import type { Params } from './tmdb';
import { isGenreOf } from './genres';
import { isoDate } from './format';

export interface Filters {
  genre: number | null;
  /** "2024" or a decade such as "1990s". */
  year: string;
  rating: number;
  lang: string;
}

export const NO_FILTERS: Filters = { genre: null, year: '', rating: 0, lang: '' };

const LANGS = ['en', 'ar', 'cn', 'da', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'nl', 'no', 'pl', 'pt', 'ru', 'sv', 'ta', 'te', 'th', 'tr', 'yo', 'zh'];
export const FILTER_LANGUAGES = LANGS;

export const YEAR_OPTIONS = (() => {
  const now = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => String(now + 1 - i));
  const decades: string[] = [];
  for (let d = Math.floor(now / 10) * 10; d >= 1920; d -= 10) decades.push(`${d}s`);
  return { years, decades };
})();

export function readFilters(params: URLSearchParams): Filters {
  const year = params.get('year') ?? '';
  const lang = params.get('lang') ?? '';
  const rating = Number(params.get('rating'));
  return {
    genre: Number(params.get('genre')) || null,
    year: /^\d{4}s?$/.test(year) ? year : '',
    rating: rating > 0 && rating < 10 ? rating : 0,
    lang: LANGS.includes(lang) ? lang : '',
  };
}

export const countFilters = (f: Filters) => [f.genre, f.year, f.rating, f.lang].filter(Boolean).length;

const yearRange = (year: string): [string, string] => {
  const from = year.slice(0, 4);
  return [`${from}-01-01`, `${year.endsWith('s') ? Number(from) + 9 : from}-12-31`];
};

/** For lists TMDB cannot filter (trending, search), the same rules run locally. */
export function matchesFilters(t: Title, f: Filters) {
  if (f.genre && !t.genres.includes(f.genre)) return false;
  if (f.rating && t.vote < f.rating) return false;
  if (f.lang && t.lang !== f.lang) return false;
  if (f.year) {
    const [from, to] = yearRange(f.year);
    if (!t.date || t.date < from || t.date > to) return false;
  }
  return true;
}

export const BROWSE_LISTS = {
  trending: 'Trending',
  popular: 'Popular',
  top: 'Top rated',
  now: 'Now playing',
  upcoming: 'Upcoming',
} as const;
export type BrowseList = keyof typeof BROWSE_LISTS;

export const listLabel = (list: BrowseList, type: MediaType) =>
  list === 'now' && type === 'tv' ? 'On air' : BROWSE_LISTS[list];

export const SORTS = {
  popularity: 'Most popular',
  rating: 'Highest rated',
  newest: 'Newest',
  oldest: 'Oldest',
} as const;
export type Sort = keyof typeof SORTS;

const DEFAULT_SORT: Record<BrowseList, Sort> = {
  trending: 'popularity', popular: 'popularity', top: 'rating', now: 'popularity', upcoming: 'popularity',
};
export const defaultSort = (list: BrowseList) => DEFAULT_SORT[list];

/** Averages mean little without voters, and date sorts surface junk entries. */
function minimumVotes(list: BrowseList, type: MediaType, sort: Sort, byRating: boolean) {
  if (list === 'upcoming') return 0;
  if (list === 'top') return type === 'movie' ? 1000 : 400;
  if (sort === 'rating' || byRating) return list === 'now' ? 20 : 200;
  return sort === 'popularity' ? 0 : 5;
}

/** Expresses a browse tab plus filters as one TMDB discover query. */
export function discoverParams(
  list: Exclude<BrowseList, 'trending'>, type: MediaType, f: Filters, sort: Sort, region: string,
): Params {
  const date = type === 'movie' ? 'primary_release_date' : 'first_air_date';
  let from = '';
  let to = '';
  const params: Params = {};

  if (list === 'now' && type === 'movie') {
    from = isoDate(-45);
    to = isoDate();
    Object.assign(params, { region, with_release_type: '2|3' });
  } else if (list === 'now') {
    Object.assign(params, { 'air_date.gte': isoDate(), 'air_date.lte': isoDate(7) });
  } else if (list === 'upcoming') {
    from = isoDate(1);
    if (type === 'movie') Object.assign(params, { region, with_release_type: '2|3' });
  } else if (sort === 'newest') {
    to = isoDate();
  }

  if (f.year) {
    const [start, end] = yearRange(f.year);
    from = from > start ? from : start;
    to = to && to < end ? to : end;
  }

  // Cinema dates are per region; first-release dates are worldwide.
  const field = params.with_release_type ? 'release_date' : date;
  params[`${field}.gte`] = from;
  params[`${field}.lte`] = to;

  params['vote_count.gte'] = minimumVotes(list, type, sort, f.rating > 0) || undefined;
  params['vote_average.gte'] = f.rating || undefined;
  params.with_genres = f.genre && isGenreOf(f.genre, type) ? f.genre : undefined;
  // Daily news and talk shows would otherwise crowd out everything people browse for.
  if (type === 'tv' && !f.genre) params.without_genres = '10763,10767';
  params.with_original_language = f.lang;
  params.sort_by = {
    popularity: 'popularity.desc', rating: 'vote_average.desc', newest: `${date}.desc`, oldest: `${date}.asc`,
  }[sort];
  return params;
}
