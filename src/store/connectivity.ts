import { configureClient } from '../lib/tmdb';
import { createStore, useStore } from './createStore';

/** Not handled by the service worker, so an answer proves the network is real. */
const PROBE_URL = `https://api.themoviedb.org/3/configuration?api_key=${import.meta.env.VITE_TMDB_API_KEY ?? ''}`;
const PROBE_INTERVAL = 8000;

/**
 * navigator.onLine only says a network interface exists. A failed request also
 * counts as offline here, until a probe gets through again.
 */
export const onlineStore = createStore(navigator.onLine);
export const useOnline = () => useStore(onlineStore);

let timer: ReturnType<typeof setTimeout> | undefined;

async function probe() {
  // With no interface at all, the "online" event will report the change.
  if (!navigator.onLine) return;
  try {
    await fetch(PROBE_URL, { cache: 'no-store' });
    onlineStore.set(true);
  } catch {
    reportNetworkFailure();
  }
}

export function reportNetworkFailure() {
  onlineStore.set(false);
  clearTimeout(timer);
  timer = setTimeout(() => void probe(), PROBE_INTERVAL);
}

configureClient({ onNetworkFailure: reportNetworkFailure });

window.addEventListener('online', () => {
  clearTimeout(timer);
  onlineStore.set(true);
});
window.addEventListener('offline', () => onlineStore.set(false));

// The library opens without any requests, so a dead connection needs asking about.
void probe();
