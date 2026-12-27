import { useEffect, useState } from 'react';
import { Bookmark, Eye, Play, Star } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { MediaType, RawDetail, Title } from '../../types/tmdb';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useOnline } from '../../store/connectivity';
import { useQuery } from '../../hooks/useQuery';
import { billing, certification, detailToTitle, pickTrailer, unitRuntime } from '../../lib/detail';
import { formatDate, formatRuntime, languageName, plural, yearOf } from '../../lib/format';
import { genreName } from '../../lib/genres';
import { isRecord, parseTitle, toTitles } from '../../lib/parse';
import { titleDetail } from '../../lib/tmdb';
import { recordView } from '../../store/history';
import { keyOf } from '../../lib/library';
import { rate, toggleShelf, useLibrary } from '../../store/library';
import { useSettings } from '../../store/settings';
import { BackButton } from '../layout/BackButton';
import { Backdrop, BackdropShade } from '../media/Backdrop';
import { ErrorMessage } from '../ui/Message';
import { Modal } from '../ui/Modal';
import { PersonCard } from '../media/PersonCard';
import { Poster } from '../media/Poster';
import { Rail } from '../ui/Rail';
import { RatingInput } from '../library/RatingInput';
import { MarqueeTitle } from './MarqueeTitle';
import { TitleRail } from './TitleRail';
import { TrailerPlayer } from './TrailerPlayer';
import { WhereToWatch } from './WhereToWatch';

/** The movie and show page. Paints at once from whatever is already known. */
export function TitleScreen({ type, id }: { type: MediaType; id: number }) {
  const { state } = useLocation();
  const entry = useLibrary()[`${type}:${id}`];
  const { data, error, retry } = useQuery(titleDetail(type, id));

  const passed = parseTitle(isRecord(state) ? state.title : null);
  const preview = passed?.id === id && passed.type === type ? passed : entry;
  const title = data ? detailToTitle(data, type) : preview;
  useDocumentTitle(title?.title);

  useEffect(() => {
    if (data) recordView(detailToTitle(data, type));
  }, [data, type]);

  if (error && !title) {
    return <div className="page gutter relative max-md:pt-20"><BackButton /><ErrorMessage error={error} onRetry={retry} /></div>;
  }

  return (
    <article>
      {title ? <TitleHero title={title} detail={data} /> : <TitleHeroSkeleton />}
      <div className="mx-auto max-w-[100rem]">
        {error ? (
          <div className="gutter"><ErrorMessage error={error} onRetry={retry} /></div>
        ) : data && title ? (
          <TitleBody detail={data} title={title} />
        ) : (
          <TitleBodySkeleton />
        )}
      </div>
    </article>
  );
}

const HERO = 'relative flex flex-col justify-end bg-bg pt-52 md:min-h-[min(46rem,82svh)] md:pt-40';
const HERO_GRID = 'gutter relative mx-auto grid w-full max-w-[100rem] grid-cols-[6.75rem_1fr] items-end gap-x-4 pb-8 md:grid-cols-[15rem_1fr] md:gap-x-10 md:pb-12';

function TitleHero({ title, detail }: { title: Title; detail: RawDetail | undefined }) {
  const { region } = useSettings();
  const online = useOnline();
  const entry = useLibrary()[keyOf(title)];
  const [playing, setPlaying] = useState(false);
  const trailer = detail && pickTrailer(detail);
  const runtime = detail ? unitRuntime(detail) : 0;

  const meta = [
    yearOf(title.date),
    detail && certification(detail, region),
    runtime > 0 && (title.type === 'tv' ? `${formatRuntime(runtime)} episodes` : formatRuntime(runtime)),
    detail?.number_of_seasons && plural(detail.number_of_seasons, 'season'),
  ].filter(Boolean);

  const shelves = [
    { shelf: 'watchlist', label: 'Watchlist', Icon: Bookmark },
    { shelf: 'favourite', label: 'Favourite', Icon: Star },
    { shelf: 'watched', label: 'Watched', Icon: Eye },
  ] as const;

  return (
    <header data-theme="dark" className={HERO}>
      <BackButton />
      <div className="absolute inset-x-0 top-0 h-96 overflow-hidden md:h-full">
        {title.backdrop && <Backdrop path={title.backdrop} eager />}
        <BackdropShade />
      </div>
      <div className={HERO_GRID}>
        <div data-shared-poster style={{ viewTransitionName: 'poster' }} className="rounded-lg md:row-span-2 md:self-end">
          <Poster path={title.poster} title={title.title} sizes="(min-width: 768px) 240px, 108px" eager />
        </div>
        <div className="min-w-0">
          <MarqueeTitle as="h1" title={title.title} className="text-[max(1.75rem,calc(clamp(2.5rem,7vw,6.5rem)*var(--fit)))]" />
          {/* Height is reserved so late-arriving details do not push the page. */}
          <ul className="mt-2.5 flex min-h-6 flex-wrap items-center gap-x-4 gap-y-1 font-medium md:min-h-7">
            {title.vote > 0 && (
              <li className="flex items-center gap-1.5">
                <Star size={17} aria-hidden className="fill-star text-star" />
                <span><span className="sr-only">TMDB rating </span>{title.vote.toFixed(1)}/10</span>
              </li>
            )}
            {meta.map((m) => <li key={String(m)}>{m}</li>)}
          </ul>
        </div>
        <div className="col-span-2 mt-5 md:col-span-1 md:col-start-2 md:mt-4">
          <ul className="flex flex-wrap gap-x-4">
            {title.genres.map((g) => genreName(g) && (
              <li key={g}>
                <Link to={`/browse?list=popular&type=${title.type}&genre=${g}`} viewTransition className="inline-flex min-h-9 items-center underline decoration-muted underline-offset-4 hover:decoration-ink">
                  {genreName(g)}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 max-w-[65ch] text-lg">{title.overview || 'TMDB has no synopsis for this title yet.'}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {(trailer || !detail) && (
              <button className="btn btn-primary" disabled={!trailer || !online} onClick={() => setPlaying(true)}>
                <Play size={19} aria-hidden className="fill-current" />
                {online ? 'Play trailer' : 'Trailer needs a connection'}
              </button>
            )}
            {shelves.map(({ shelf, label, Icon }) => {
              const on = Boolean(entry?.[shelf]);
              return (
                <button key={shelf} className="btn btn-quiet" aria-pressed={on} onClick={() => toggleShelf(title, shelf)}>
                  <Icon size={19} aria-hidden className={on && shelf !== 'watched' ? 'fill-current' : ''} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {playing && trailer && (
        <Modal title={trailer.name} onClose={() => setPlaying(false)} className="max-w-[min(72rem,calc((100dvh-7rem)*16/9))]">
          <TrailerPlayer videoKey={trailer.key} name={trailer.name} />
        </Modal>
      )}
    </header>
  );
}

const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });

function facts(d: RawDetail, title: Title): [string, string][] {
  const original = d.original_title ?? d.original_name;
  const rows: [string, string | false | undefined][] = [
    ['Released', title.date && formatDate(title.date)],
    ['Status', d.status],
    ['Original title', original !== title.title && original],
    ['Language', title.lang && languageName(title.lang)],
    ['Episodes', d.number_of_episodes ? String(d.number_of_episodes) : undefined],
    ['Budget', d.budget ? money(d.budget) : undefined],
    ['Box office', d.revenue ? money(d.revenue) : undefined],
    ['Studio', d.production_companies?.slice(0, 3).map((c) => c.name).join(', ')],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

function TitleBody({ detail, title }: { detail: RawDetail; title: Title }) {
  const { region } = useSettings();
  const entry = useLibrary()[keyOf(title)];
  const cast = (detail.credits ?? detail.aggregate_credits)?.cast.slice(0, 24) ?? [];
  const credits = billing(detail);
  const seasons = detail.seasons?.filter((s) => s.season_number > 0) ?? [];
  // Recommendations beat "similar", which only matches keywords.
  const pool = detail.recommendations?.results.length ? detail.recommendations : detail.similar;
  const similar = toTitles(pool?.results ?? [], title.type).filter((t) => t.poster);

  return (
    <>
      <div className="gutter mt-10 grid gap-10 md:grid-cols-2 md:gap-16">
        <RatingInput value={entry?.rating} onChange={(r) => rate(title, r)} />
        <WhereToWatch providers={detail['watch/providers']?.results[region]} region={region} />
      </div>

      {cast.length > 0 && (
        <Rail heading="Cast">
          {cast.map((c) => (
            <li key={c.id} className="w-32 md:w-36">
              <PersonCard id={c.id} name={c.name} profile={c.profile_path} role={c.character ?? c.roles?.[0]?.character ?? ''} />
            </li>
          ))}
        </Rail>
      )}

      {credits.length > 0 && (
        <section aria-label="Crew" className="gutter mt-12 md:mt-16">
          {detail.tagline && <p className="mb-5 text-center text-xl text-muted">{detail.tagline}</p>}
          <dl className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-center gap-x-6 gap-y-1 text-center">
            {credits.map(({ label, people }) => (
              <div key={label} className="flex flex-wrap items-baseline justify-center gap-x-2.5">
                <dt className="text-base text-muted">{label}</dt>
                {people.map((p) => (
                  <dd key={p.id}>
                    <Link to={`/person/${p.id}`} viewTransition className="billing-name inline-flex min-h-11 items-center hover:text-accent-text">{p.name}</Link>
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </section>
      )}

      {seasons.length > 0 && (
        <Rail heading="Seasons">
          {seasons.map((s) => (
            <li key={s.id} className="w-32 md:w-36">
              <Poster path={s.poster_path} title={s.name} sizes="144px" />
              <h3 className="mt-2 truncate font-semibold">{s.name}</h3>
              <p className="truncate text-base text-muted">{[yearOf(s.air_date), plural(s.episode_count, 'episode')].filter(Boolean).join(', ')}</p>
            </li>
          ))}
        </Rail>
      )}

      <section className="gutter mt-10 md:mt-14">
        <h2 className="heading">Details</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          {facts(detail, title).map(([label, value]) => (
            <div key={label}>
              <dt className="text-base text-muted">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {similar.length > 0 && <TitleRail heading="Similar titles" titles={similar} />}
    </>
  );
}

const TitleHeroSkeleton = () => (
  <div data-theme="dark" className={HERO} role="status" aria-label="Loading title">
    <BackButton />
    <div className={HERO_GRID}>
      <div className="skeleton aspect-2/3 rounded-lg md:row-span-2" />
      <div>
        <div className="skeleton h-[clamp(2.5rem,6vw,5.5rem)] w-4/5" />
        <div className="skeleton mt-3 h-5 w-48" />
      </div>
      <div className="col-span-2 mt-5 md:col-span-1 md:col-start-2 md:mt-4">
        <div className="skeleton h-5 w-40" />
        <div className="skeleton mt-4 h-24 max-w-[65ch]" />
        <div className="mt-6 flex flex-wrap gap-2.5">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-11 w-32" />)}</div>
      </div>
    </div>
  </div>
);

const TitleBodySkeleton = () => (
  <div className="gutter" role="status" aria-label="Loading details">
    <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-16">
      <div className="skeleton h-20" />
      <div className="skeleton h-48" />
    </div>
    <div className="mt-14 flex gap-3.5 overflow-hidden">
      {Array.from({ length: 10 }, (_, i) => <div key={i} className="skeleton aspect-4/5 w-32 flex-none md:w-36" />)}
    </div>
  </div>
);
