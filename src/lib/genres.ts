import type { MediaType } from '../types/tmdb';

/** TMDB's genre ids are stable, so they ship with the app and work offline. */
const MOVIE: Record<number, string> = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
  99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History',
  27: 'Horror', 10402: 'Music', 9648: 'Mystery', 10749: 'Romance',
  878: 'Science Fiction', 10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western',
};
const TV: Record<number, string> = {
  10759: 'Action & Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
  99: 'Documentary', 18: 'Drama', 10751: 'Family', 10762: 'Kids', 9648: 'Mystery',
  10763: 'News', 10764: 'Reality', 10765: 'Sci-Fi & Fantasy', 10766: 'Soap',
  10767: 'Talk', 10768: 'War & Politics', 37: 'Western',
};

const toList = (map: Record<number, string>) =>
  Object.entries(map)
    .map(([id, name]) => ({ id: Number(id), name }))
    .sort((a, b) => a.name.localeCompare(b.name));

const LISTS = { movie: toList(MOVIE), tv: toList(TV), all: toList({ ...TV, ...MOVIE }) };

export const genreList = (type: MediaType | 'all') => LISTS[type];
export const genreName = (id: number) => MOVIE[id] ?? TV[id];
export const isGenreOf = (id: number, type: MediaType) => id in (type === 'movie' ? MOVIE : TV);
