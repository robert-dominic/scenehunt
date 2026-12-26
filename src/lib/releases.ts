import type { Paged, RawListItem } from '../types/tmdb';
import { isoDate } from './format';
import { toTitles } from './parse';

/**
 * Finds newly released titles. Shared by the page and the service worker, so
 * nothing in here may touch the DOM or localStorage.
 */
const STATE_CACHE = 'scenehunt-release-state';
const STATE_URL = '/release-state.json';
const WINDOW_DAYS = 14;
/** TMDB lists every festival short; these limits keep alerts to real releases. */
const MIN_POPULARITY = 5;
const MAX_KNOWN = 400;

export interface Release {
  key: string;
  title: string;
  path: string;
  onWatchlist: boolean;
}

/** A watchlist title, with what is needed to notice its release day. */
export interface Tracked {
  key: string;
  title: string;
  path: string;
  date: string;
  addedOn: string;
}

/** What the service worker needs to check without the page being open. */
export interface BackgroundState {
  enabled: boolean;
  url: string;
  tracked: Tracked[];
  known: string[];
}

export const releaseWindow = () => ({
  'release_date.gte': isoDate(-WINDOW_DAYS),
  'release_date.lte': isoDate(),
  // Keeps out anniversary re-runs of older movies.
  'primary_release_date.gte': isoDate(-120),
});

export const newMovies = (page: Paged<RawListItem>) =>
  toTitles(page.results, 'movie').filter((t) => t.poster && t.popularity >= MIN_POPULARITY);

export function collectReleases(page: Paged<RawListItem>, tracked: Tracked[]): Release[] {
  const oldest = isoDate(-WINDOW_DAYS);
  const today = isoDate();
  const releases = new Map<string, Release>();
  for (const { key, title, path, date, addedOn } of tracked) {
    // Only titles saved before they came out: "it is here" is news just once.
    if (date >= oldest && date <= today && date > addedOn) releases.set(key, { key, title, path, onWatchlist: true });
  }
  for (const t of newMovies(page)) {
    const key = `movie:${t.id}`;
    if (!releases.has(key)) releases.set(key, { key, title: t.title, path: `/movie/${t.id}`, onWatchlist: false });
  }
  return [...releases.values()];
}

export const remember = (known: string[], releases: Release[]) =>
  [...new Set([...releases.map((r) => r.key), ...known])].slice(0, MAX_KNOWN);

export async function readState(): Promise<BackgroundState | null> {
  const response = await (await caches.open(STATE_CACHE)).match(STATE_URL);
  return response ? (response.json() as Promise<BackgroundState>) : null;
}

export const writeState = async (state: BackgroundState) =>
  (await caches.open(STATE_CACHE)).put(STATE_URL, new Response(JSON.stringify(state)));

/** One notification per check, however many titles came out. */
export async function notify(registration: ServiceWorkerRegistration, fresh: Release[]) {
  const mine = fresh.filter((r) => r.onWatchlist);
  const lead = mine[0] ?? fresh[0];
  if (!lead) return;
  const rest = fresh.length - 1;
  await registration.showNotification(
    mine.length ? `${lead.title} is out now` : rest ? `${fresh.length} new movies are out` : `New in cinemas: ${lead.title}`,
    {
      body: mine.length
        ? `It is on your watchlist.${rest ? ` ${rest} more new ${rest === 1 ? 'release' : 'releases'} to see.` : ''}`
        : fresh.slice(0, 4).map((r) => r.title).join(', '),
      icon: '/icons/icon-192.png',
      tag: 'new-releases',
      data: { path: fresh.length === 1 ? lead.path : '/new' },
    },
  );
}

export async function checkInBackground(registration: ServiceWorkerRegistration) {
  const state = await readState();
  if (!state?.enabled) return;
  const url = new URL(state.url);
  for (const [key, value] of Object.entries(releaseWindow())) url.searchParams.set(key, value);
  const response = await fetch(url);
  if (!response.ok) return;
  const releases = collectReleases((await response.json()) as Paged<RawListItem>, state.tracked);
  const fresh = releases.filter((r) => !state.known.includes(r.key));
  await writeState({ ...state, known: remember(state.known, releases) });
  await notify(registration, fresh);
}
