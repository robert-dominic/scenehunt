import { useCallback, useEffect, useSyncExternalStore } from 'react';
import {
  ensure, ensureFirstPage, loadNextPage, readEntry, subscribeEntry, type PagedData,
} from '../lib/queryCache';
import type { ListRequest, Request } from '../lib/tmdb';
import { useOnline } from '../store/connectivity';

function useEntry<T>(key: string) {
  const subscribe = useCallback((fn: () => void) => subscribeEntry(key, fn), [key]);
  return useSyncExternalStore(subscribe, () => readEntry<T>(key));
}

/** Cached GET. Refetches when stale, and by itself once a lost connection returns. */
export function useQuery<T>(request: Request<T> | null) {
  const key = request?.url ?? '';
  const online = useOnline();
  const { data, error } = useEntry<T>(key);

  useEffect(() => {
    if (key) ensure(key);
  }, [key, online]);

  return { data, error: data ? undefined : error, retry: () => ensure(key, true) };
}

/** Infinite list. `list` must build the same URLs for as long as `key` is the same. */
export function useInfiniteList(list: ListRequest) {
  const key = `list:${list(1).url}`;
  const online = useOnline();
  const { data, error, fetching } = useEntry<PagedData>(key);

  useEffect(() => {
    ensureFirstPage(key, list);
    // `key` already captures everything `list` depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, online]);

  return {
    data,
    error,
    fetching,
    hasMore: !!data && data.page < data.totalPages,
    loadMore: () => loadNextPage(key, list),
    retry: () => (data ? loadNextPage(key, list) : ensureFirstPage(key, list, true)),
  };
}
