import { registerSW } from 'virtual:pwa-register';
import { createPersistentStore, createStore, useStore } from './createStore';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000;

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  ('standalone' in navigator && navigator.standalone === true);

const installEventStore = createStore<BeforeInstallPromptEvent | null>(null);
const installedStore = createStore(isStandalone());
const updateReadyStore = createStore(false);
const bannerDismissedStore = createPersistentStore('scenehunt:install-dismissed', (raw) => raw === true);

/** iPhones and iPads never fire the install event, so they get written steps. */
export const isIos =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

export function useInstall() {
  const event = useStore(installEventStore);
  return {
    canInstall: event !== null,
    installed: useStore(installedStore),
    dismissed: useStore(bannerDismissedStore),
  };
}

export async function promptInstall() {
  const event = installEventStore.get();
  if (!event) return;
  installEventStore.set(null); // The browser allows each event to be used once.
  await event.prompt();
  if ((await event.userChoice).outcome === 'dismissed') dismissInstallBanner();
}

export const dismissInstallBanner = () => bannerDismissedStore.set(true);

export const useUpdateReady = () => useStore(updateReadyStore);
export const dismissUpdate = () => updateReadyStore.set(false);

let activateUpdate: (() => Promise<void>) | undefined;

export function applyUpdate() {
  // The plugin skips its own reload when the update lands during a first visit.
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  void activateUpdate?.();
}

export function initPwa() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEventStore.set(e as BeforeInstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => {
    installEventStore.set(null);
    installedStore.set(true);
  });
  activateUpdate = registerSW({
    onNeedRefresh: () => updateReadyStore.set(true),
    onRegisteredSW: (_url, registration) => {
      if (registration) {
        setInterval(() => {
          if (navigator.onLine) registration.update().catch(() => undefined);
        }, UPDATE_CHECK_INTERVAL);
      }
    },
  });
}
