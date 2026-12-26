export type MediaType = 'movie' | 'tv';

export interface Paged<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

/** A movie, show or person as TMDB lists return them. */
export interface RawListItem {
  id: number;
  media_type?: MediaType | 'person';
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  profile_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  original_language?: string;
  popularity?: number;
  known_for_department?: string;
}

/** Normalised title used by every list, card and store in the app. */
export interface Title {
  id: number;
  type: MediaType;
  title: string;
  overview: string;
  poster: string | null;
  backdrop: string | null;
  date: string;
  vote: number;
  votes: number;
  genres: number[];
  lang: string;
  popularity: number;
}

export interface PersonSummary {
  id: number;
  name: string;
  profile: string | null;
  department: string;
}

export interface RawCast {
  id: number;
  name: string;
  profile_path: string | null;
  character?: string;
  roles?: { character: string; episode_count: number }[];
  total_episode_count?: number;
}

export interface RawCrew {
  id: number;
  name: string;
  profile_path: string | null;
  department: string;
  job?: string;
  jobs?: { job: string; episode_count: number }[];
}

export interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface RegionProviders {
  link: string;
  flatrate?: Provider[];
  free?: Provider[];
  ads?: Provider[];
  rent?: Provider[];
  buy?: Provider[];
}

export interface Season {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
}

export interface RawDetail extends Omit<RawListItem, 'media_type'> {
  genres: { id: number; name: string }[];
  tagline?: string;
  status?: string;
  runtime?: number | null;
  episode_run_time?: number[];
  last_episode_to_air?: { runtime: number | null } | null;
  number_of_seasons?: number;
  number_of_episodes?: number;
  seasons?: Season[];
  created_by?: { id: number; name: string }[];
  production_companies?: { id: number; name: string }[];
  original_title?: string;
  original_name?: string;
  budget?: number;
  revenue?: number;
  credits?: { cast: RawCast[]; crew: RawCrew[] };
  aggregate_credits?: { cast: RawCast[]; crew: RawCrew[] };
  videos?: { results: Video[] };
  recommendations?: Paged<RawListItem>;
  similar?: Paged<RawListItem>;
  'watch/providers'?: { results: Record<string, RegionProviders | undefined> };
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] };
}

export interface RawPersonCredit extends RawListItem {
  character?: string;
  job?: string;
  department?: string;
  episode_count?: number;
}

export interface PersonDetail {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  known_for_department: string;
  combined_credits: { cast: RawPersonCredit[]; crew: RawPersonCredit[] };
}
