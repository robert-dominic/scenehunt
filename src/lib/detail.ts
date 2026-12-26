import type { MediaType, RawDetail, Title } from '../types/tmdb';
import { toTitle } from './parse';

export const detailToTitle = (d: RawDetail, type: MediaType): Title =>
  toTitle({ ...d, genre_ids: d.genres.map((g) => g.id) }, type)!;

/** Minutes for one movie or one episode; 0 when TMDB does not know. */
export const unitRuntime = (d: RawDetail) =>
  d.runtime || d.episode_run_time?.[0] || d.last_episode_to_air?.runtime || 0;

/** Minutes to watch the whole thing: a movie, or every episode of a show. */
export const totalRuntime = (d: RawDetail, type: MediaType) =>
  unitRuntime(d) * (type === 'tv' ? d.number_of_episodes ?? 0 : 1);

export function certification(d: RawDetail, region: string) {
  for (const code of [region, 'US']) {
    const release = d.release_dates?.results.find((r) => r.iso_3166_1 === code);
    const cert =
      release?.release_dates.find((r) => r.certification)?.certification ??
      d.content_ratings?.results.find((r) => r.iso_3166_1 === code)?.rating;
    if (cert) return cert;
  }
  return '';
}

export function pickTrailer(d: RawDetail) {
  const videos = (d.videos?.results ?? []).filter((v) => v.site === 'YouTube');
  return (
    videos.find((v) => v.type === 'Trailer' && v.official) ??
    videos.find((v) => v.type === 'Trailer') ??
    videos.find((v) => v.type === 'Teaser')
  );
}

export interface Credit {
  label: string;
  people: { id: number; name: string }[];
}

const FILM_JOBS: [string, string[]][] = [
  ['Directed by', ['Director']],
  ['Written by', ['Screenplay', 'Writer', 'Story']],
  ['Produced by', ['Producer']],
  ['Cinematography', ['Director of Photography']],
  ['Edited by', ['Editor']],
  ['Music by', ['Original Music Composer', 'Music']],
];

/** Key crew, grouped the way a poster's billing block lists them. */
export function billing(d: RawDetail): Credit[] {
  const crew = (d.credits ?? d.aggregate_credits)?.crew ?? [];
  const groups: Credit[] = FILM_JOBS.map(([label, jobs]) => {
    const seen = new Map<number, string>();
    for (const c of crew) {
      const held = c.job ? [c.job] : (c.jobs ?? []).map((j) => j.job);
      if (held.some((j) => jobs.includes(j))) seen.set(c.id, c.name);
    }
    return { label, people: [...seen].slice(0, 4).map(([id, name]) => ({ id, name })) };
  });
  if (d.created_by?.length) groups.unshift({ label: 'Created by', people: d.created_by });
  return groups.filter((g) => g.people.length > 0);
}
