import type { MediaType, PersonSummary, RawListItem, Title } from '../types/tmdb';

type Fields = Record<string, unknown>;

export const isRecord = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v);
export const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
/** TMDB image paths look like "/abc123.jpg"; anything else is dropped. */
const imagePath = (v: unknown) => (typeof v === 'string' && /^\/[\w-]+\.\w+$/.test(v) ? v : null);
const numbers = (v: unknown) => (Array.isArray(v) ? v.filter((n) => typeof n === 'number') : []);

export function toTitle(raw: RawListItem, type?: MediaType): Title | null {
  const media = type ?? raw.media_type;
  if (media !== 'movie' && media !== 'tv') return null;
  return {
    id: raw.id,
    type: media,
    title: raw.title ?? raw.name ?? 'Untitled',
    overview: raw.overview ?? '',
    poster: raw.poster_path ?? null,
    backdrop: raw.backdrop_path ?? null,
    date: raw.release_date ?? raw.first_air_date ?? '',
    vote: raw.vote_average ?? 0,
    votes: raw.vote_count ?? 0,
    genres: raw.genre_ids ?? [],
    lang: raw.original_language ?? '',
    popularity: raw.popularity ?? 0,
  };
}

export const toTitles = (raw: RawListItem[], type?: MediaType) =>
  raw.map((r) => toTitle(r, type)).filter((t) => t !== null);

export const toPerson = (raw: RawListItem): PersonSummary => ({
  id: raw.id,
  name: raw.name ?? '',
  profile: raw.profile_path ?? null,
  department: raw.known_for_department ?? '',
});

/** Validates a title read back from storage or an imported file. */
export function parseTitle(raw: unknown): Title | null {
  if (!isRecord(raw)) return null;
  const { id, type } = raw;
  if (typeof id !== 'number' || !Number.isInteger(id) || (type !== 'movie' && type !== 'tv')) return null;
  return {
    id,
    type,
    title: str(raw.title) || 'Untitled',
    overview: str(raw.overview),
    poster: imagePath(raw.poster),
    backdrop: imagePath(raw.backdrop),
    date: /^\d{4}-\d{2}-\d{2}$/.test(str(raw.date)) ? str(raw.date) : '',
    vote: num(raw.vote),
    votes: num(raw.votes),
    genres: numbers(raw.genres),
    lang: str(raw.lang),
    popularity: num(raw.popularity),
  };
}

/** Converts an entry from SceneHunt's original favourites list (raw TMDB movies). */
export function parseLegacyFavourite(raw: unknown): Title | null {
  if (!isRecord(raw)) return null;
  const genres = Array.isArray(raw.genres)
    ? raw.genres.filter(isRecord).map((g) => g.id)
    : raw.genre_ids;
  return parseTitle({
    ...raw, type: 'movie', genres,
    poster: raw.poster_path, backdrop: raw.backdrop_path, date: raw.release_date,
    vote: raw.vote_average, votes: raw.vote_count, lang: raw.original_language,
  });
}
