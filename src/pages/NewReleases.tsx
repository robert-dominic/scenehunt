import { useEffect, useState } from 'react';
import { ErrorMessage, Message } from '../components/ui/Message';
import { ReleaseAlerts } from '../components/settings/ReleaseAlerts';
import { TitleCard, TitleCardSkeleton } from '../components/title/TitleCard';
import { TitleRail } from '../components/title/TitleRail';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useQuery } from '../hooks/useQuery';
import { discoverParams, NO_FILTERS } from '../lib/filters';
import { formatDay, isoDate, regionName } from '../lib/format';
import { toTitles } from '../lib/parse';
import { newMovies } from '../lib/releases';
import { discover } from '../lib/tmdb';
import { keyOf } from '../lib/library';
import { useLibrary } from '../store/library';
import { markReleasesSeen, releasesRequest, useUnseenReleases } from '../store/releases';
import { useSettings } from '../store/settings';

export function Component() {
  useDocumentTitle('New releases');
  const { region } = useSettings();
  const library = useLibrary();
  const unseen = useUnseenReleases();
  // Opening the page clears the bell, but "New" stays on the cards for this visit.
  const [flagged] = useState(unseen);
  useEffect(() => { if (unseen.length) markReleasesSeen(); }, [unseen]);

  const { data, error, retry } = useQuery(releasesRequest(region));
  const soon = useQuery(discover('movie', discoverParams('upcoming', 'movie', NO_FILTERS, 'popularity', region)));

  const releases = data && newMovies(data);
  const today = isoDate();
  const saved = Object.values(library)
    .filter((e) => e.watchlist && e.date >= isoDate(-30) && e.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date));
  const upcoming = soon.data && toTitles(soon.data.results, 'movie').filter((t) => t.poster && t.date > today);

  return (
    <div className="page">
      <div className="gutter">
        <h1 className="page-title">New releases</h1>
        <p className="mt-2 text-muted">In cinemas in {regionName(region)} over the last two weeks</p>
        <div className="mt-4 max-w-3xl border-y border-line"><ReleaseAlerts /></div>
      </div>

      {saved.length > 0 && <TitleRail heading="On your watchlist, out now" titles={saved} />}

      <section className="gutter mt-10">
        <h2 className="heading mb-4">In cinemas now</h2>
        {error && <ErrorMessage error={error} onRetry={retry} />}
        {releases?.length === 0 && (
          <Message title="A quiet two weeks" body="Nothing notable has opened in your region. You can change your region in Settings." />
        )}
        <ul className="poster-grid">
          {releases?.map((t) => (
            <li key={keyOf(t)}>
              <TitleCard title={t} listId="new" note={`${flagged.includes(keyOf(t)) ? 'New, out' : 'Out'} ${formatDay(t.date)}`} />
            </li>
          ))}
          {!data && !error && Array.from({ length: 8 }, (_, i) => <li key={i}><TitleCardSkeleton /></li>)}
        </ul>
      </section>

      {!soon.error && (upcoming === undefined || upcoming.length > 0) && (
        <TitleRail heading="Coming soon" more="/browse?list=upcoming" titles={upcoming} note={(t) => formatDay(t.date)} />
      )}
    </div>
  );
}
