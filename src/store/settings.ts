import { configureClient } from '../lib/tmdb';
import { createPersistentStore, useStore } from './createStore';

export type Theme = 'light' | 'dark' | 'system';

export interface Settings {
  theme: Theme;
  /** ISO 3166-1 region for where-to-watch, certifications and cinema dates. */
  region: string;
  /** TMDB language tag used for titles and synopses. */
  language: string;
  hideWatched: boolean;
  rotateSpotlight: boolean;
  /** Notify about new releases. */
  notify: boolean;
  /** Allow the Christmas look in December. */
  festive: boolean;
}

export const LANGUAGES = [
  ['en-US', 'English'], ['ar-SA', 'Arabic'], ['zh-CN', 'Chinese'], ['nl-NL', 'Dutch'],
  ['fr-FR', 'French'], ['de-DE', 'German'], ['hi-IN', 'Hindi'], ['it-IT', 'Italian'],
  ['ja-JP', 'Japanese'], ['ko-KR', 'Korean'], ['pl-PL', 'Polish'], ['pt-BR', 'Portuguese (Brazil)'],
  ['es-ES', 'Spanish'], ['tr-TR', 'Turkish'],
] as const;

export const REGIONS = [
  'AR', 'AU', 'AT', 'BE', 'BR', 'CA', 'CL', 'CO', 'CZ', 'DK', 'EG', 'FI', 'FR', 'DE', 'GH', 'GR',
  'HK', 'HU', 'IN', 'ID', 'IE', 'IL', 'IT', 'JP', 'KE', 'MY', 'MX', 'NL', 'NZ', 'NG', 'NO', 'PH',
  'PL', 'PT', 'RO', 'SA', 'SG', 'ZA', 'KR', 'ES', 'SE', 'CH', 'TW', 'TH', 'TR', 'UA', 'AE', 'GB', 'US',
];

const deviceRegion = () => {
  const region = new Intl.Locale(navigator.language).region;
  return region && REGIONS.includes(region) ? region : 'US';
};

export const parseSettings = (raw: unknown): Settings => {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<Settings>;
  return {
    theme: s.theme === 'light' || s.theme === 'system' ? s.theme : 'dark',
    region: s.region && REGIONS.includes(s.region) ? s.region : deviceRegion(),
    language: LANGUAGES.some(([code]) => code === s.language) ? s.language! : 'en-US',
    hideWatched: s.hideWatched === true,
    rotateSpotlight: s.rotateSpotlight !== false,
    notify: s.notify === true,
    festive: s.festive !== false,
  };
};

export const settingsStore = createPersistentStore('scenehunt:settings', parseSettings);

// Registered before any other listener, so nobody requests the old language.
const syncLanguage = () => configureClient({ language: settingsStore.get().language });
syncLanguage();
settingsStore.subscribe(syncLanguage);

export const useSettings = () => useStore(settingsStore);
export const updateSettings = (patch: Partial<Settings>) =>
  settingsStore.set((prev) => ({ ...prev, ...patch }));

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme() {
  const { theme } = settingsStore.get();
  const dark = theme === 'dark' || (theme === 'system' && prefersDark.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b100d' : '#f5f8f5');
}

export function initTheme() {
  applyTheme();
  settingsStore.subscribe(applyTheme);
  prefersDark.addEventListener('change', applyTheme);
}
