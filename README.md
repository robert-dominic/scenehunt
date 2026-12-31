# SceneHunt

Installable movie and TV discovery app with where-to-watch info, a library that works offline, on-device recommendations and new release alerts. Built with React, TypeScript and the TMDB API.

**[Open SceneHunt](https://scenehunt.robertbuilds.website)**

[![CI](https://github.com/robert-dominic/scenehunt/actions/workflows/ci.yml/badge.svg)](https://github.com/robert-dominic/scenehunt/actions/workflows/ci.yml)

There is no account to create. Your favourites, watchlist and ratings stay on your device.

![Home screen](docs/screenshots/home.jpg)

| Title page | Browse | Stats |
| --- | --- | --- |
| ![Title page](docs/screenshots/title.jpg) | ![Browse](docs/screenshots/browse.jpg) | ![Stats](docs/screenshots/stats.jpg) |

| Mobile home | Mobile title page | Mobile library |
| --- | --- | --- |
| ![Mobile home](docs/screenshots/mobile-home.jpg) | ![Mobile title page](docs/screenshots/mobile-title.jpg) | ![Mobile library](docs/screenshots/mobile-library.jpg) |

## Features

**Discover**
- Home screen with a rotating trending spotlight, rails for trending, popular and top rated titles, and your recent views
- Browse trending, popular, top rated, now playing and upcoming, for movies and TV, with infinite scroll
- Filter by genre, year or decade, rating and original language. Filters live in the URL, so they can be shared
- Search with live suggestions, recent searches and trending titles. Press `/` to jump to it

**Title and person pages**
- Backdrop art, trailer, cast, crew, seasons, age rating, runtime, where to watch, and similar titles
- Filmographies by department for everyone in the cast and crew

**Library**
- Favourites, watchlist, watched marks and ratings out of 10, all with undo
- Sorting, filtering, and stats: total time watched, favourite genres and rating spread
- "Because you liked" recommendations. TMDB supplies the candidates; the ranking against your library happens on your device
- Export and import as JSON, with merge or replace

**New releases**
- A bell with a count of movies that have opened since your last visit, plus a page for this fortnight's releases and what is coming soon
- Optional notifications for new movies and for watchlist titles on release day

**Everywhere**
- A Christmas look from 1 December to 1 January, with a switch in Settings
- Light, dark and device themes
- Keyboard navigation, screen reader announcements and reduced motion support

## Tech stack

- React 19, TypeScript, React Router 7
- Tailwind CSS 4, Lucide icons, self-hosted Sofia Sans
- Vite 7, `vite-plugin-pwa` and Workbox
- [TMDB API](https://developer.themoviedb.org/)

State, data fetching and the shared poster transition use small local modules and the browser's View Transitions API rather than extra libraries.

## Run locally

```bash
git clone https://github.com/robert-dominic/scenehunt.git
cd scenehunt
npm install
```

Create a [TMDB account](https://www.themoviedb.org/), get an API key, and put it in a `.env` file in the project root:

```env
VITE_TMDB_API_KEY=your_api_key_here
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Type-checks, then builds to `dist` |
| `npm run preview` | Serves the build. Use this to test offline behaviour, since the service worker is off in development |
| `npm test` | Runs the Playwright tests. Needs Google Chrome installed |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Type-checks the app, service worker and tests |

## Project structure

```
src/
├── components/
│   ├── brand/      Logo, snow and the settings animation
│   ├── browse/     Spotlight, search, filters, infinite grid
│   ├── layout/     App shell, navigation, notices
│   ├── library/    Stats and rating input
│   ├── media/      Posters, portraits, backdrops
│   ├── settings/   Install card and release alerts
│   ├── title/      Title page, cards, rails, trailer
│   └── ui/         Modal, tabs, toggle, messages
├── hooks/          Data fetching, URL state, media queries
├── lib/            TMDB client, filters, recommendations, stats. Never imports from store
├── pages/          One lazily loaded module per route
├── store/          Library, settings, history, releases, connectivity, PWA state
├── types/          TMDB and library types
└── sw.ts           Service worker
tests/              Playwright tests and the fake TMDB they run against
```

## Tests

`npm test` builds the app and runs it in Chrome against a fake TMDB, so it needs no API key. The tests cover browsing, search, title pages, the library, offline use, release alerts, mobile navigation, and an accessibility scan of the main screens in both themes. GitHub Actions runs them on every push to `main` and every pull request.

## Deployment

The app is a static site. On Vercel, import the repository and add `VITE_TMDB_API_KEY` as an environment variable. `vercel.json` already handles client-side routing and cache headers. Any other host needs to serve `index.html` for unknown paths, use HTTPS, and send `sw.js` with `Cache-Control: no-cache`.

Vite puts `VITE_` variables into the browser bundle, so anyone can read the TMDB key on a deployed site. To keep it private, route requests through a small server function.

## Install and offline use

- **Chrome, Edge, Android:** use the in-app Install button in Settings, or the browser's install option
- **iPhone and iPad:** in Safari, tap Share, then Add to Home Screen

| Content | Offline behaviour |
| --- | --- |
| App itself | Always opens |
| Library | Fully usable, including edits. Details and posters are saved when you add a title online |
| TMDB pages you have opened | Last copy, kept for up to 7 days |
| Posters and artwork | Kept for up to 30 days |
| New searches and lists | Explains that you are offline, then loads by itself when you reconnect |
| Trailers | Need a connection |

### Release alerts

There is no server, so nothing is pushed. The service worker checks TMDB itself:

- **Installed with Chrome or Edge:** about once a day, even while the app is closed. The browser decides the exact timing
- **Other browsers, including iPhone:** only while the app is open. The bell still catches up on the next visit

When a new version is available, the app asks before it reloads.

## Credits

<img src="public/tmdb-logo.svg" alt="TMDB" width="160">

This product uses the TMDB API but is not endorsed or certified by TMDB.

Streaming availability is provided by [JustWatch](https://www.justwatch.com/).
