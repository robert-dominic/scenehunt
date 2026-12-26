import { keyOf } from '../lib/library';
import { useLibrary } from '../store/library';
import { useSettings } from '../store/settings';
import type { Title } from '../types/tmdb';

/** Applies the "hide what I have watched" preference to a list. */
export function useVisible() {
  const { hideWatched } = useSettings();
  const library = useLibrary();
  return (titles: Title[]) =>
    hideWatched ? titles.filter((t) => !library[keyOf(t)]?.watched) : titles;
}
