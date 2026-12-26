import type { Title } from '../../types/tmdb';
import { keyOf } from '../../lib/library';
import { Rail } from '../ui/Rail';
import { TitleCard, TitleCardSkeleton } from './TitleCard';

interface TitleRailProps {
  heading: string;
  more?: string;
  /** Undefined while loading. */
  titles: Title[] | undefined;
  /** Replaces the year and rating line under each poster. */
  note?: (title: Title) => string;
}

export const TitleRail = ({ heading, more, titles, note }: TitleRailProps) => (
  <Rail heading={heading} more={more}>
    {titles
      ? titles.map((t) => (
          <li key={keyOf(t)} className="rail-card"><TitleCard title={t} listId={heading} note={note?.(t)} /></li>
        ))
      : Array.from({ length: 10 }, (_, i) => (
          <li key={i} className="rail-card"><TitleCardSkeleton /></li>
        ))}
  </Rail>
);
