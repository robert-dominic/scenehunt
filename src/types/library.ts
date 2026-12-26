import type { Title } from './tmdb';

export type Shelf = 'favourite' | 'watchlist' | 'watched';

export interface LibraryEntry extends Title {
  /** Timestamps of when the title joined each shelf. */
  favourite?: number;
  watchlist?: number;
  watched?: number;
  /** Personal rating, 1 to 10. */
  rating?: number;
  /** Total minutes. Absent until details have been fetched. */
  runtime?: number;
}

export type Library = Record<string, LibraryEntry>;
