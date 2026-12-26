import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { useInfiniteList } from '../../hooks/useQuery';
import { ErrorMessage } from '../ui/Message';
import { TitleCardSkeleton } from '../title/TitleCard';

/** Pages fetched on scroll before asking, so sparse filters cannot fetch forever. */
const AUTO_PAGES = 12;

interface InfiniteGridProps {
  list: ReturnType<typeof useInfiniteList>;
  /** Grid items to show after local filtering. */
  children: ReactNode[];
  empty: ReactNode;
}

const Skeletons = ({ count }: { count: number }) =>
  Array.from({ length: count }, (_, i) => <li key={`skeleton-${i}`}><TitleCardSkeleton /></li>);

export function InfiniteGrid({ list, children, empty }: InfiniteGridProps) {
  const { data, error, fetching, hasMore, loadMore, retry } = list;
  const sentinel = useRef<HTMLDivElement>(null);
  const [autoLimit, setAutoLimit] = useState(AUTO_PAGES);
  const page = data?.page ?? 0;
  const auto = hasMore && !error && !fetching && page < autoLimit;

  const loadMoreRef = useRef(loadMore);
  useEffect(() => { loadMoreRef.current = loadMore; });

  useEffect(() => {
    if (!auto || !sentinel.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry?.isIntersecting) loadMoreRef.current(); },
      { rootMargin: '900px' },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [auto, page]);

  if (!data && error) return <ErrorMessage error={error} onRetry={retry} />;
  if (!data) return <ul className="poster-grid" aria-label="Loading"><Skeletons count={18} /></ul>;

  const searching = hasMore && !error && page < autoLimit;
  return (
    <>
      <h2 className="sr-only">Results</h2>
      {children.length === 0 && !searching && !hasMore && empty}
      <ul className="poster-grid">
        {children}
        {searching && <Skeletons count={6} />}
      </ul>
      <p role="status" className="sr-only">{searching ? '' : `${children.length} results shown`}</p>
      <div ref={sentinel} />
      {error && (
        <div role="alert" className="mt-8 flex flex-wrap items-center gap-4">
          <p className="text-muted">{error.kind === 'offline' ? 'You are offline, so no more can load.' : 'The next page failed to load.'}</p>
          <button className="btn btn-quiet" onClick={retry}>Try again</button>
        </div>
      )}
      {hasMore && !searching && !error && (
        <div className="mt-8 flex flex-wrap items-center gap-4">
          {children.length === 0 && <p className="text-muted">No matches in the first {page} pages.</p>}
          <button
            className="btn btn-quiet"
            disabled={fetching}
            onClick={() => { setAutoLimit(page + AUTO_PAGES); loadMore(); }}
          >
            Load more
          </button>
        </div>
      )}
    </>
  );
}
