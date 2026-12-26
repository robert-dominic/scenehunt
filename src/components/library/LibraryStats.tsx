import { Link } from 'react-router-dom';
import { formatRuntime, plural } from '../../lib/format';
import { libraryStats } from '../../lib/stats';
import { useLibrary } from '../../store/library';
import { Message } from '../ui/Message';

const Tile = ({ label, value, note }: { label: string; value: string; note: string }) => (
  <div className="border-t-2 border-line pt-3">
    <dt className="text-muted">{label}</dt>
    <dd className="font-display text-6xl leading-none font-extrabold">{value}</dd>
    <dd className="mt-1 text-base text-muted">{note}</dd>
  </div>
);

export function LibraryStats() {
  const stats = libraryStats(useLibrary());
  const { movies, shows, minutes, average, rated, unknownRuntime } = stats;
  const genres = stats.genres.slice(0, 8);
  const topGenre = genres[0]?.count ?? 1;
  const topRating = Math.max(...stats.ratings, 1);

  if (!movies && !shows && !genres.length) {
    return (
      <Message title="No stats yet" body="Mark something as watched, rate it or add it to favourites, and your numbers build up here."
        action={<Link to="/browse" viewTransition className="btn btn-primary">Browse titles</Link>} />
    );
  }

  return (
    <div className="mt-8">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
        <Tile
          label="Time watched"
          value={minutes >= 60 ? `${Math.round(minutes / 60).toLocaleString()}h` : `${minutes}m`}
          note={unknownRuntime
            ? `${plural(unknownRuntime, 'title')} without a known runtime`
            : minutes >= 2880 ? `${(minutes / 1440).toFixed(1)} days, shows counted in full` : `${formatRuntime(minutes)}, shows counted in full`}
        />
        <Tile label="Movies watched" value={movies.toLocaleString()} note="Marked as watched" />
        <Tile label="Shows watched" value={shows.toLocaleString()} note="Marked as watched" />
        <Tile label="Average rating" value={average?.toFixed(1) ?? 'None'} note={rated ? `From ${plural(rated, 'rating')}` : 'Rate a title to start'} />
      </dl>

      <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-16">
        {genres.length > 0 && (
          <section>
            <h2 className="heading">Favourite genres</h2>
            <p className="text-base text-muted">Titles you have watched or favourited</p>
            <ul className="mt-4">
              {genres.map((g) => (
                <li key={g.id} title={`${g.name}: ${plural(g.count, 'title')}`} className="grid min-h-9 grid-cols-[8.5rem_1fr] items-center gap-3">
                  <span className="truncate">{g.name}</span>
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="h-4 rounded-r bg-accent" style={{ width: `${(g.count / topGenre) * 85}%` }} />
                    <span className="tabular-nums">{g.count}<span className="sr-only"> titles</span></span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {rated > 0 && (
          <section>
            <h2 className="heading">Your ratings</h2>
            <p className="text-base text-muted">Titles at each score out of 10</p>
            <ol className="mt-4 grid grid-cols-10 gap-0.5">
              {stats.ratings.map((count, i) => (
                <li key={i} title={`${i + 1}/10: ${plural(count, 'title')}`} className="text-center">
                  <span className="sr-only">Rated {i + 1}: {plural(count, 'title')}</span>
                  <span aria-hidden className="flex h-44 flex-col items-center justify-end border-b border-line">
                    {count > 0 && <span className="text-base tabular-nums">{count}</span>}
                    <span className="w-full max-w-6 rounded-t bg-accent" style={{ height: `${(count / topRating) * 82}%` }} />
                  </span>
                  <span aria-hidden className="text-base text-muted tabular-nums">{i + 1}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
