import { Link } from 'react-router-dom';
import { useFestive } from '../hooks/useFestive';
import { Hero, HeroSkeleton } from '../components/browse/Hero';
import { ErrorMessage } from '../components/ui/Message';
import { TitleRail } from '../components/title/TitleRail';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useQuery } from '../hooks/useQuery';
import { useVisible } from '../hooks/useVisible';
import { toTitles } from '../lib/parse';
import { discoverParams, NO_FILTERS } from '../lib/filters';
import { genreList } from '../lib/genres';
import { CHRISTMAS_KEYWORD } from '../lib/season';
import { rankForLibrary, seedsFrom } from '../lib/recommendations';
import { discover, recommendationsFor, trending, type Request } from '../lib/tmdb';
import type { MediaType, Paged, RawListItem } from '../types/tmdb';
import { useRecentViews } from '../store/history';
import { keyOf } from '../lib/library';
import type { LibraryEntry } from '../types/library';
import { useLibrary } from '../store/library';
import { useSettings } from '../store/settings';

interface QueryRailProps {
  heading: string;
  more?: string;
  type?: MediaType;
  request: Request<Paged<RawListItem>>;
}

function QueryRail({ heading, more, type, request }: QueryRailProps) {
  const { data, error } = useQuery(request);
  const visible = useVisible();
  // One failed rail should not break the page; the hero reports a lost connection.
  if (error) return null;
  return <TitleRail heading={heading} more={more} titles={data && visible(toTitles(data.results, type))} />;
}

function BecauseRail({ seed }: { seed: LibraryEntry }) {
  const library = useLibrary();
  const { data } = useQuery(recommendationsFor(seed.type, seed.id));
  const picks = data && rankForLibrary(toTitles(data.results), library);
  if (picks && picks.length < 4) return null;
  return <TitleRail heading={`Because you liked ${seed.title}`} titles={picks} />;
}

export function Component() {
  useDocumentTitle(undefined);
  const { region } = useSettings();
  const library = useLibrary();
  const recent = useRecentViews();
  const festive = useFestive();
  const visible = useVisible();
  const trend = useQuery(trending('all', 'day'));
  const seeds = seedsFrom(library, 3);
  const popular = (type: MediaType) =>
    discover(type, discoverParams('popular', type, NO_FILTERS, 'popularity', region));
  const top = (type: MediaType) =>
    discover(type, discoverParams('top', type, NO_FILTERS, 'rating', region));

  const trendTitles = trend.data && visible(toTitles(trend.data.results));
  const spotlight = trendTitles?.filter((t) => t.backdrop && t.overview).slice(0, 5);

  return (
    <>
      <h1 className="sr-only">SceneHunt</h1>
      {trend.error ? (
        <div className="page gutter"><ErrorMessage error={trend.error} onRetry={trend.retry} /></div>
      ) : spotlight ? (
        <Hero titles={spotlight} />
      ) : (
        <HeroSkeleton />
      )}
      <div className="mx-auto max-w-[100rem]">
        {recent.length > 0 && <TitleRail heading="Continue browsing" titles={recent} />}
        {!trend.error && <TitleRail heading="Trending today" more="/browse" titles={trendTitles} />}
        {festive && (
          <QueryRail
            heading="Christmas movies"
            type="movie"
            request={discover('movie', { with_keywords: CHRISTMAS_KEYWORD, sort_by: 'popularity.desc', 'vote_count.gte': 300 })}
          />
        )}
        {seeds.slice(0, 1).map((s) => <BecauseRail key={keyOf(s)} seed={s} />)}
        <QueryRail heading="Popular movies" more="/browse?list=popular" type="movie" request={popular('movie')} />
        <QueryRail heading="Popular shows" more="/browse?list=popular&type=tv" type="tv" request={popular('tv')} />
        {seeds.slice(1).map((s) => <BecauseRail key={keyOf(s)} seed={s} />)}
        <QueryRail heading="Top rated movies" more="/browse?list=top" type="movie" request={top('movie')} />
        <QueryRail heading="Top rated shows" more="/browse?list=top&type=tv" type="tv" request={top('tv')} />
        <section className="gutter mt-10 md:mt-14">
          <h2 className="heading">Movies by genre</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {genreList('movie').map((g) => (
              <li key={g.id}>
                <Link to={`/browse?list=popular&genre=${g.id}`} viewTransition className="btn btn-quiet">{g.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
