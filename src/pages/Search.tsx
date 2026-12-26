import { Link } from 'react-router-dom';
import { FilterBar, Select } from '../components/browse/FilterBar';
import { InfiniteGrid } from '../components/browse/InfiniteGrid';
import { Message } from '../components/ui/Message';
import { PersonCard } from '../components/media/PersonCard';
import { SearchBox } from '../components/browse/SearchBox';
import { Tabs } from '../components/ui/Tabs';
import { TitleCard } from '../components/title/TitleCard';
import { TitleRail } from '../components/title/TitleRail';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useIsDesktop } from '../hooks/useMediaQuery';
import { useInfiniteList, useQuery } from '../hooks/useQuery';
import { useOnline } from '../store/connectivity';
import { oneOf, useUrlState } from '../hooks/useUrlState';
import { countFilters, matchesFilters, readFilters } from '../lib/filters';
import { genreList } from '../lib/genres';
import { toPerson, toTitle, toTitles } from '../lib/parse';
import { search, trending } from '../lib/tmdb';
import { keyOf } from '../lib/library';
import type { RawListItem, Title } from '../types/tmdb';

const KINDS = [['multi', 'All'], ['movie', 'Movies'], ['tv', 'TV shows'], ['person', 'People']] as const;
const SORTS = { relevance: 'Best match', rating: 'Highest rated', newest: 'Newest', oldest: 'Oldest' };
type Sort = keyof typeof SORTS;

const compare: Record<Exclude<Sort, 'relevance'>, (a: Title, b: Title) => number> = {
  rating: (a, b) => b.vote - a.vote,
  newest: (a, b) => b.date.localeCompare(a.date),
  oldest: (a, b) => (a.date || '9999').localeCompare(b.date || '9999'),
};

export function Component() {
  const [params] = useUrlState();
  const query = params.get('q')?.trim() ?? '';
  const desktop = useIsDesktop();
  useDocumentTitle(query ? `Results for ${query}` : 'Search');
  return (
    <div className="page">
      <div className="gutter">
        <h1 className="page-title truncate pb-1">{query && desktop ? `“${query}”` : 'Search'}</h1>
        {!desktop && <div className="relative z-20 mt-4"><SearchBox /></div>}
      </div>
      {query ? <Results key={query} query={query} /> : <Idle />}
    </div>
  );
}

function Idle() {
  const { data } = useQuery(trending('all', 'day'));
  const online = useOnline();
  if (!online && !data) {
    return (
      <div className="gutter">
        <Message title="Search needs a connection" body="Everything in your library is still here while you are offline."
          action={<Link to="/library" viewTransition className="btn btn-primary">Open your library</Link>} />
      </div>
    );
  }
  return (
    <>
      <TitleRail heading="People are looking at" titles={data && toTitles(data.results)} />
      <section className="gutter mt-10">
        <h2 className="heading">Start with a genre</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {genreList('movie').map((g) => (
            <li key={g.id}><Link to={`/browse?list=popular&genre=${g.id}`} viewTransition className="btn btn-quiet">{g.name}</Link></li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Results({ query }: { query: string }) {
  const [params, patch] = useUrlState();
  const kind = oneOf(params.get('kind'), KINDS.map(([k]) => k), 'multi');
  const sort = oneOf(params.get('sort'), Object.keys(SORTS) as Sort[], 'relevance');
  const filters = readFilters(params);
  const filtering = kind !== 'person' && countFilters(filters) > 0;
  const results = useInfiniteList((page) => search(kind, query, page));

  const asTitle = (raw: RawListItem) => toTitle(raw, kind === 'movie' || kind === 'tv' ? kind : undefined);
  const isPerson = (raw: RawListItem) => kind === 'person' || raw.media_type === 'person';

  let items = results.data?.items ?? [];
  if (kind !== 'person') {
    // Filters and sorts describe titles, so people step aside while one is on.
    if (filtering) items = items.filter((raw) => { const t = asTitle(raw); return t && matchesFilters(t, filters); });
    if (sort !== 'relevance') {
      items = items
        .flatMap((raw) => { const title = asTitle(raw); return title ? [{ raw, title }] : []; })
        .sort((a, b) => compare[sort](a.title, b.title))
        .map(({ raw }) => raw);
    }
  }

  return (
    <div className="gutter">
      <div className="mt-4"><Tabs label="Result type" options={KINDS} value={kind} onChange={(k) => patch({ kind: k === 'multi' ? '' : k })} /></div>
      {kind !== 'person' && (
        <div className="mt-2">
          <FilterBar filters={filters} type={kind === 'multi' ? 'all' : kind} onChange={patch}>
            <Select label="Sort by" value={sort} onChange={(s) => patch({ sort: s === 'relevance' ? '' : s })}>
              {Object.entries(SORTS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </Select>
          </FilterBar>
        </div>
      )}
      <div className="mt-6">
        <InfiniteGrid
          key={params.toString()}
          list={results}
          empty={
            <Message
              title={`Nothing found for “${query}”`}
              body={filtering ? 'Some results may be hidden by your filters.' : 'Check the spelling, or try the original title.'}
              action={filtering && (
                <button className="btn btn-primary" onClick={() => patch({ genre: '', year: '', rating: '', lang: '' })}>Clear filters</button>
              )}
            />
          }
        >
          {items.map((raw) => {
            if (isPerson(raw)) {
              const p = toPerson(raw);
              return <li key={`person:${p.id}`}><PersonCard id={p.id} name={p.name} role={p.department} profile={p.profile} /></li>;
            }
            const t = asTitle(raw)!;
            return <li key={keyOf(t)}><TitleCard title={t} listId="search" /></li>;
          })}
        </InfiniteGrid>
      </div>
    </div>
  );
}
