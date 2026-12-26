import { FilterBar, Select } from '../components/browse/FilterBar';
import { InfiniteGrid } from '../components/browse/InfiniteGrid';
import { Message } from '../components/ui/Message';
import { Tabs } from '../components/ui/Tabs';
import { TitleCard } from '../components/title/TitleCard';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useInfiniteList } from '../hooks/useQuery';
import { oneOf, useUrlState } from '../hooks/useUrlState';
import { useVisible } from '../hooks/useVisible';
import {
  BROWSE_LISTS, countFilters, defaultSort, discoverParams, listLabel, matchesFilters, readFilters, SORTS,
  type BrowseList, type Sort,
} from '../lib/filters';
import { isGenreOf } from '../lib/genres';
import { toTitles } from '../lib/parse';
import { discover, trending } from '../lib/tmdb';
import { keyOf } from '../lib/library';
import { useSettings } from '../store/settings';

const LISTS = Object.keys(BROWSE_LISTS) as BrowseList[];
const SORT_KEYS = Object.keys(SORTS) as Sort[];
const TYPES = [['movie', 'Movies'], ['tv', 'TV shows']] as const;

export function Component() {
  const [params, patch] = useUrlState();
  const { region } = useSettings();
  const visible = useVisible();
  const list = oneOf(params.get('list'), LISTS, 'trending');
  const type = oneOf(params.get('type'), ['movie', 'tv'], 'movie');
  const sort = oneOf(params.get('sort'), SORT_KEYS, defaultSort(list));
  const raw = readFilters(params);
  // Movies and shows have different genres; drop one that does not carry over.
  const filters = { ...raw, genre: raw.genre && isGenreOf(raw.genre, type) ? raw.genre : null };
  useDocumentTitle(`${listLabel(list, type)} ${type === 'movie' ? 'movies' : 'shows'}`);

  const results = useInfiniteList((page) =>
    list === 'trending'
      ? trending(type, 'week', page)
      : discover(type, discoverParams(list, type, filters, sort, region), page),
  );

  const titles = visible(toTitles(results.data?.items ?? [], type))
    .filter((t) => list !== 'trending' || matchesFilters(t, filters));

  return (
    <div className="page gutter">
      <h1 className="page-title">Browse</h1>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <Tabs
          label="List"
          options={LISTS.map((l) => [l, listLabel(l, type)] as const)}
          value={list}
          onChange={(next) => patch({ list: next, sort: '' })}
        />
        <Tabs label="Type" options={TYPES} value={type} onChange={(next) => patch({ type: next })} />
      </div>
      <div className="mt-2 mb-6">
        <FilterBar filters={filters} type={type} onChange={patch}>
          {list !== 'trending' && (
            <Select label="Sort by" value={sort} onChange={(next) => patch({ sort: next === defaultSort(list) ? '' : next })}>
              {SORT_KEYS.map((s) => <option key={s} value={s}>{SORTS[s]}</option>)}
            </Select>
          )}
        </FilterBar>
      </div>
      <InfiniteGrid
        key={params.toString()}
        list={results}
        empty={
          <Message
            title="No titles match"
            body={countFilters(filters) ? 'Try a lower rating, a wider range of years, or fewer filters.' : 'This list is empty in your region right now.'}
          />
        }
      >
        {titles.map((t, i) => <li key={keyOf(t)}><TitleCard title={t} listId="browse" eager={i < 6} /></li>)}
      </InfiniteGrid>
    </div>
  );
}
