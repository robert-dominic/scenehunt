import { useId, useRef, type MouseEvent } from 'react';
import { Bookmark, Star } from 'lucide-react';
import { Link, useLocation, useViewTransitionState } from 'react-router-dom';
import type { Title } from '../../types/tmdb';
import { yearOf } from '../../lib/format';
import { pathOf } from '../../lib/paths';
import { claimSharedPoster, wasTapped } from '../../lib/sharedPoster';
import { keyOf } from '../../lib/library';
import { toggleShelf, useLibrary } from '../../store/library';
import { Poster } from '../media/Poster';

const GRID_SIZES = '(min-width: 768px) 190px, 45vw';

interface TitleCardProps {
  title: Title;
  /** Names the list this card sits in, so repeats elsewhere stay distinct. */
  listId: string;
  note?: string;
  eager?: boolean;
}

export function TitleCard({ title, listId, note, eager }: TitleCardProps) {
  const to = pathOf(title);
  const cardId = `${listId}/${keyOf(title)}`;
  const poster = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const { pathname } = useLocation();
  const transitioning = useViewTransitionState(to);
  const entry = useLibrary()[keyOf(title)];
  // On the way back, the card that was tapped receives the poster again.
  const receives = transitioning && wasTapped(keyOf(title), cardId) && !/^\/(movie|tv)\//.test(pathname);

  const year = yearOf(title.date);
  const vote = title.votes > 0 || title.vote > 0 ? title.vote.toFixed(1) : '';

  const open = (e: MouseEvent) => {
    if (!e.metaKey && !e.ctrlKey) claimSharedPoster(keyOf(title), cardId, poster.current);
  };

  return (
    <article className="group relative min-w-0">
      <div
        ref={poster}
        data-shared-poster
        style={{ viewTransitionName: receives ? 'poster' : undefined }}
        className="rounded-lg transition-transform duration-200 ease-out group-active:scale-[0.98] hover:brightness-110"
      >
        <Poster path={title.poster} title={title.title} sizes={GRID_SIZES} eager={eager} />
      </div>
      <Link
        to={to}
        state={{ title }}
        viewTransition
        onClick={open}
        aria-labelledby={labelId}
        className="absolute inset-0 rounded-lg"
      />
      <button
        onClick={() => toggleShelf(title, 'watchlist')}
        aria-pressed={Boolean(entry?.watchlist)}
        aria-label={`Watchlist: ${title.title}`}
        data-theme="dark"
        className="icon-btn absolute top-1.5 right-1.5 bg-bg/80 hover:bg-bg"
      >
        <Bookmark size={20} className={entry?.watchlist ? 'fill-accent-text text-accent-text' : ''} />
      </button>
      <div className="mt-2 flex items-start gap-1">
        <div id={labelId} className="min-w-0 flex-1">
          <h3 className="truncate leading-snug font-semibold">{title.title}</h3>
          <p className="truncate text-base text-muted">
            {note ?? [year, vote && `${vote}/10`].filter(Boolean).join(', ')}
          </p>
        </div>
        <button
          onClick={() => toggleShelf(title, 'favourite')}
          aria-pressed={Boolean(entry?.favourite)}
          aria-label={`Favourite: ${title.title}`}
          className="icon-btn relative -mt-1 -mr-2 text-muted hover:text-star"
        >
          <Star size={20} className={entry?.favourite ? 'fill-star text-star' : ''} />
        </button>
      </div>
    </article>
  );
}

export const TitleCardSkeleton = () => (
  <div aria-hidden>
    <div className="skeleton aspect-2/3 rounded-lg" />
    <div className="mt-2 h-10.5">
      <div className="skeleton h-4 w-4/5" />
      <div className="skeleton mt-2 h-3.5 w-2/5" />
    </div>
  </div>
);
