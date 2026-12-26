import { Link } from 'react-router-dom';
import { Select } from '../components/browse/FilterBar';
import { LibraryStats } from '../components/library/LibraryStats';
import { Message } from '../components/ui/Message';
import { Tabs } from '../components/ui/Tabs';
import { TitleCard } from '../components/title/TitleCard';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { oneOf, useUrlState } from '../hooks/useUrlState';
import { formatRuntime, plural, yearOf } from '../lib/format';
import { genreName } from '../lib/genres';
import { keyOf } from '../lib/library';
import type { LibraryEntry, Shelf } from '../types/library';
import { useLibrary } from '../store/library';

const VIEWS = ['watchlist', 'favourite', 'watched', 'stats'] as const;
const SORTS = {
  added: 'Recently added', title: 'Title A to Z', yours: 'Your rating',
  vote: 'TMDB rating', newest: 'Newest release', shortest: 'Shortest first',
};
type Sort = keyof typeof SORTS;

const EMPTY: Record<Shelf, [string, string]> = {
  watchlist: ['Your watchlist is empty', 'Tap the bookmark on any poster to save it for later.'],
  favourite: ['No favourites yet', 'Tap the star under any poster. Favourites shape your recommendations.'],
  watched: ['Nothing marked as watched', 'Open a title and press Watched, or give it a rating.'],
};

const compare = (sort: Sort, shelf: Shelf) => (a: LibraryEntry, b: LibraryEntry) => {
  switch (sort) {
    case 'title': return a.title.localeCompare(b.title);
    case 'yours': return (b.rating ?? 0) - (a.rating ?? 0);
    case 'vote': return b.vote - a.vote;
    case 'newest': return b.date.localeCompare(a.date);
    case 'shortest': return (a.runtime || Infinity) - (b.runtime || Infinity) || 0;
    case 'added': return (b[shelf] ?? 0) - (a[shelf] ?? 0);
  }
};

export function Component() {
  useDocumentTitle('Library');
  const [params, patch] = useUrlState();
  const library = useLibrary();
  const view = oneOf(params.get('shelf'), VIEWS, 'watchlist');
  const count = (shelf: Shelf) => Object.values(library).filter((e) => e[shelf]).length;
  const tabs = [
    ['watchlist', `Watchlist ${count('watchlist')}`],
    ['favourite', `Favourites ${count('favourite')}`],
    ['watched', `Watched ${count('watched')}`],
    ['stats', 'Stats'],
  ] as const;

  return (
    <div className="page gutter">
      <h1 className="page-title">Library</h1>
      <div className="mt-5">
        <Tabs label="Shelf" options={tabs} value={view} onChange={(shelf) => patch({ shelf, genre: '' })} />
      </div>
      {view === 'stats' ? <LibraryStats /> : <ShelfView shelf={view} />}
    </div>
  );
}

function ShelfView({ shelf }: { shelf: Shelf }) {
  const [params, patch] = useUrlState();
  const all = Object.values(useLibrary()).filter((e) => e[shelf]);
  const sort = oneOf(params.get('sort'), Object.keys(SORTS) as Sort[], 'added');
  const type = oneOf(params.get('type'), ['movie', 'tv'], '');
  const genre = Number(params.get('genre')) || 0;
  const text = params.get('find') ?? '';

  if (all.length === 0) {
    const [title, body] = EMPTY[shelf];
    return <Message title={title} body={body} action={<Link to="/browse" viewTransition className="btn btn-primary">Browse titles</Link>} />;
  }

  const genres = [...new Set(all.flatMap((e) => e.genres))]
    .flatMap((id) => { const name = genreName(id); return name ? [{ id, name }] : []; })
    .sort((a, b) => a.name.localeCompare(b.name));
  const needle = text.trim().toLocaleLowerCase();
  const shown = all
    .filter((e) => (!type || e.type === type) && (!genre || e.genres.includes(genre)) && e.title.toLocaleLowerCase().includes(needle))
    .sort(compare(sort, shelf));
  const minutes = shown.reduce((sum, e) => sum + (e.runtime ?? 0), 0);

  const note = (e: LibraryEntry) =>
    e.rating ? `You: ${e.rating}/10` : [yearOf(e.date), e.runtime && e.type === 'movie' && formatRuntime(e.runtime)].filter(Boolean).join(', ');

  return (
    <>
      <div role="group" aria-label="Sort and filter" className="mt-2 flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Find in this shelf"
          placeholder="Find a title"
          className="field w-full placeholder:text-muted sm:w-52"
          value={text}
          onChange={(e) => patch({ find: e.target.value })}
        />
        <Select label="Sort by" value={sort} onChange={(s) => patch({ sort: s === 'added' ? '' : s })}>
          {Object.entries(SORTS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </Select>
        <Select label="Type" value={type} active={!!type} onChange={(t) => patch({ type: t })}>
          <option value="">Movies and shows</option>
          <option value="movie">Movies</option>
          <option value="tv">TV shows</option>
        </Select>
        <Select label="Genre" value={String(genre || '')} active={!!genre} onChange={(g) => patch({ genre: g })}>
          <option value="">Any genre</option>
          {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
      </div>
      <p role="status" className="mt-4 mb-5 text-muted">
        {plural(shown.length, 'title')}{minutes > 0 && `, ${formatRuntime(minutes)} in total`}
      </p>
      {shown.length === 0 && (
        <Message title="No matches on this shelf" body="Nothing here fits those filters."
          action={<button className="btn btn-primary" onClick={() => patch({ find: '', type: '', genre: '' })}>Clear filters</button>} />
      )}
      <h2 className="sr-only">Titles</h2>
      <ul className="poster-grid">
        {shown.map((e, i) => <li key={keyOf(e)}><TitleCard title={e} listId={`library-${shelf}`} note={note(e)} eager={i < 6} /></li>)}
      </ul>
    </>
  );
}
