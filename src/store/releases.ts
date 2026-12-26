import { isRecord } from '../lib/parse';
import { pathOf } from '../lib/paths';
import {
  collectReleases, notify, readState, releaseWindow, remember, writeState, type Tracked,
} from '../lib/releases';
import { discover, fetchJson } from '../lib/tmdb';
import { isoDate } from '../lib/format';
import { onlineStore } from './connectivity';
import { createPersistentStore, createStore, useStore } from './createStore';
import { keyOf } from '../lib/library';
import { getLibrary } from './library';
import { settingsStore, updateSettings } from './settings';
import { toast } from './toast';

const SYNC_TAG = 'new-releases';
const DAY = 24 * 60 * 60 * 1000;
const CHECK_INTERVAL = 3 * 60 * 60 * 1000;

interface PeriodicSync {
  register: (tag: string, options: { minInterval: number }) => Promise<void>;
  unregister: (tag: string) => Promise<void>;
}

interface ReleaseState {
  /** Release dates differ by region, so each region starts fresh. */
  region: string;
  known: string[];
  unseen: string[];
}

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string') : []);
const releaseStore = createPersistentStore<ReleaseState>('scenehunt:releases', (raw) => {
  const s = isRecord(raw) ? raw : {};
  return { region: typeof s.region === 'string' ? s.region : '', known: strings(s.known), unseen: strings(s.unseen) };
});
const backgroundStore = createStore(false);

export const useUnseenReleases = () => useStore(releaseStore).unseen;
/** True when the browser agreed to run checks while the app is closed. */
export const useBackgroundChecks = () => useStore(backgroundStore);

export const canNotify = 'Notification' in window && 'serviceWorker' in navigator;

export const releasesRequest = (region: string) =>
  discover('movie', { region, with_release_type: '2|3', sort_by: 'popularity.desc', ...releaseWindow() });

const localDay = (timestamp: number) => {
  const d = new Date(timestamp);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const trackedTitles = (): Tracked[] =>
  Object.values(getLibrary())
    .filter((e) => e.watchlist && e.date >= isoDate(-30))
    .map((e) => ({ key: keyOf(e), title: e.title, path: pathOf(e), date: e.date, addedOn: localDay(e.watchlist!) }));

function showBadge(count: number) {
  if (!('setAppBadge' in navigator)) return;
  (count ? navigator.setAppBadge(count) : navigator.clearAppBadge()).catch(() => undefined);
}

export function markReleasesSeen() {
  releaseStore.set((prev) => ({ ...prev, unseen: [] }));
  showBadge(0);
}

async function checkReleases() {
  if (!onlineStore.get()) return;
  const { region, notify: wanted } = settingsStore.get();
  const request = releasesRequest(region);
  const tracked = trackedTitles();
  try {
    const releases = collectReleases(await fetchJson(request.url), tracked);
    const before = releaseStore.get();
    const firstRun = before.region !== region;
    // On the first run everything is new, which is the same as nothing being news.
    const fresh = firstRun ? [] : releases.filter((r) => !before.known.includes(r.key));
    const current = new Set(releases.map((r) => r.key));
    const unseen = firstRun ? [] : [...fresh.map((r) => r.key), ...before.unseen.filter((k) => current.has(k))];
    const known = remember(firstRun ? [] : before.known, releases);
    releaseStore.set({ region, known, unseen });
    showBadge(unseen.length);

    if (!('caches' in window)) return;
    const background = await readState();
    const alreadyTold = background?.known ?? [];
    await writeState({ enabled: wanted, url: request.url, tracked, known: [...new Set([...known, ...alreadyTold])] });
    // Someone looking at the app sees the badge; a notification would only repeat it.
    if (wanted && document.hidden) {
      const registration = await navigator.serviceWorker.ready;
      await notify(registration, fresh.filter((r) => !alreadyTold.includes(r.key)));
    }
  } catch {
    // Not worth interrupting anyone: the next check will catch up.
  }
}

async function periodicSync() {
  if (!canNotify) return undefined;
  const registration = await navigator.serviceWorker.ready;
  return (registration as unknown as { periodicSync?: PeriodicSync }).periodicSync;
}

/** Browsers only grant this to installed apps, so a refusal is normal. */
async function registerBackgroundChecks() {
  try {
    const sync = await periodicSync();
    await sync?.register(SYNC_TAG, { minInterval: DAY });
    backgroundStore.set(Boolean(sync));
  } catch {
    backgroundStore.set(false);
  }
}

export async function setReleaseAlerts(on: boolean) {
  if (on && (await Notification.requestPermission()) !== 'granted') {
    toast('Notifications are blocked. Allow them for SceneHunt in your browser settings.', { tone: 'error' });
    return;
  }
  updateSettings({ notify: on });
  if (on) {
    await registerBackgroundChecks();
    toast('Release alerts are on');
  } else {
    backgroundStore.set(false);
    await (await periodicSync())?.unregister(SYNC_TAG).catch(() => undefined);
  }
}

export function initReleases() {
  // Permission can be withdrawn in the browser while the app is closed.
  if (settingsStore.get().notify && (!canNotify || Notification.permission !== 'granted')) updateSettings({ notify: false });
  if (settingsStore.get().notify) void registerBackgroundChecks();

  void checkReleases();
  setInterval(() => void checkReleases(), CHECK_INTERVAL);
  onlineStore.subscribe(() => void checkReleases());

  let last = settingsStore.get();
  settingsStore.subscribe(() => {
    const next = settingsStore.get();
    if (next.region !== last.region || next.notify !== last.notify) void checkReleases();
    last = next;
  });
}
