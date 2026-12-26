import { test as base, type BrowserContext, type Page } from '@playwright/test';

/** A small, predictable stand-in for TMDB. */
const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const movie = (id: number, extra: object = {}) => ({
  id,
  title: `Movie ${id}`,
  overview: `The story of movie ${id}.`,
  poster_path: `/poster${id}.jpg`,
  backdrop_path: `/backdrop${id}.jpg`,
  release_date: id % 2 ? '1999-03-31' : '2014-11-05',
  vote_average: 8,
  vote_count: 5000,
  genre_ids: id % 2 ? [28, 878] : [18],
  original_language: 'en',
  popularity: 50,
  ...extra,
});
const show = (id: number) => {
  const { title, release_date, ...rest } = movie(id);
  return { ...rest, name: title.replace('Movie', 'Show'), first_air_date: release_date };
};

const PAGES = 5;
const list = (page: number, make: (id: number) => object) => ({
  page,
  total_pages: PAGES,
  total_results: PAGES * 20,
  results: Array.from({ length: 20 }, (_, i) => make((page - 1) * 20 + i + 1)),
});

const empty = { page: 1, total_pages: 1, total_results: 0, results: [] };

const detail = (type: string, id: number) => ({
  ...(type === 'tv' ? show(id) : movie(id)),
  genres: [{ id: 28, name: 'Action' }, { id: 878, name: 'Science Fiction' }],
  runtime: type === 'movie' ? 120 : undefined,
  episode_run_time: [],
  last_episode_to_air: { runtime: 50 },
  number_of_seasons: 2,
  number_of_episodes: 12,
  [type === 'tv' ? 'aggregate_credits' : 'credits']: {
    cast: [{ id: 501, name: 'Ada Actor', profile_path: null, character: 'Hero' }],
    crew: [{ id: 502, name: 'Dee Director', profile_path: null, department: 'Directing', job: 'Director' }],
  },
  videos: { results: [{ id: 'v', key: 'abc123', name: 'Official Trailer', site: 'YouTube', type: 'Trailer', official: true }] },
  recommendations: list(1, (n) => movie(n + 200, { media_type: 'movie' })),
  similar: empty,
  'watch/providers': {
    results: { GB: { link: 'https://www.themoviedb.org', flatrate: [{ provider_id: 1, provider_name: 'Streamly', logo_path: '/logo.jpg' }] } },
  },
});

function respond(url: URL): object | null {
  const path = url.pathname.replace('/3', '');
  const page = Number(url.searchParams.get('page') ?? 1);
  let match: RegExpMatchArray | null;

  if (path.startsWith('/trending/')) return list(page, (id) => ({ ...movie(id), media_type: 'movie' }));
  if (path === '/discover/tv') return list(page, show);
  if (path === '/discover/movie') {
    const recent = url.searchParams.get('release_date.gte');
    return list(page, (id) => movie(id, recent ? { release_date: day(-2) } : {}));
  }
  if (path.startsWith('/search/')) {
    const query = url.searchParams.get('query');
    return query === 'nothing' ? empty : list(page, (id) => ({ ...movie(id), media_type: 'movie' }));
  }
  if ((match = path.match(/^\/(movie|tv)\/(\d+)\/recommendations$/))) return list(1, (id) => movie(id + 200, { media_type: 'movie' }));
  if ((match = path.match(/^\/(movie|tv)\/(\d+)$/))) return match[2] === '404' ? null : detail(match[1]!, Number(match[2]));
  if (path.startsWith('/person/')) {
    return {
      id: 502, name: 'Dee Director', biography: 'Makes movies.', birthday: '1970-07-30', deathday: null,
      place_of_birth: 'London', profile_path: null, known_for_department: 'Directing',
      combined_credits: {
        cast: [{ ...movie(7), media_type: 'movie', character: 'Cameo' }],
        crew: [1, 2, 3].map((id) => ({ ...movie(id), media_type: 'movie', department: 'Directing', job: 'Director' })),
      },
    };
  }
  return {};
}

const CORS = { 'access-control-allow-origin': '*' };
const PIXEL = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><path fill="#2a9352" d="M0 0h200v300H0z"/></svg>';

export async function mockTmdb(context: BrowserContext) {
  await context.route('https://api.themoviedb.org/**', (route) => {
    const body = respond(new URL(route.request().url()));
    return route.fulfill({ status: body ? 200 : 404, headers: CORS, json: body ?? {} });
  });
  await context.route('https://image.tmdb.org/**', (route) =>
    route.fulfill({ headers: CORS, contentType: 'image/svg+xml', body: PIXEL }));
  await context.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'player' }));
}

/** Every test gets the fake TMDB and fails on any uncaught page error. */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ context }, run) => {
      const errors: string[] = [];
      context.on('weberror', (e) => errors.push(e.error().message));
      await mockTmdb(context);
      await run();
      base.expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect } from '@playwright/test';

export const readStore = (page: Page, key: string) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(`scenehunt:${k}`) ?? 'null'), key);

/** Seeds localStorage once, so later reloads keep what the test changed. */
export const seed = (page: Page, values: Record<string, unknown>) =>
  page.addInitScript((entries) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, JSON.stringify(value));
  }, values);

export const entry = (id: number, marks: object) => ({ id, type: 'movie', title: `Movie ${id}`, genres: [28], poster: `/poster${id}.jpg`, ...marks });
