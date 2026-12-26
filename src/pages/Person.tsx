import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackButton } from '../components/layout/BackButton';
import { ErrorMessage } from '../components/ui/Message';
import { Portrait } from '../components/media/Portrait';
import { Tabs } from '../components/ui/Tabs';
import { pathOf } from '../lib/paths';
import { TitleRail } from '../components/title/TitleRail';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useQuery } from '../hooks/useQuery';
import { formatDate, plural, yearOf } from '../lib/format';
import { hideBroken, imageUrl } from '../lib/images';
import { toTitle } from '../lib/parse';
import { personDetail } from '../lib/tmdb';
import { keyOf } from '../lib/library';
import type { PersonDetail, RawPersonCredit, Title } from '../types/tmdb';

interface FilmographyRow {
  title: Title;
  roles: string[];
}

/** Credits grouped by department, one row per title, newest first. */
function filmography(person: PersonDetail) {
  const departments = new Map<string, Map<string, FilmographyRow>>();
  const add = (department: string, credit: RawPersonCredit, role: string) => {
    const title = toTitle(credit);
    if (!title) return;
    const rows = departments.get(department) ?? new Map<string, FilmographyRow>();
    departments.set(department, rows);
    const row = rows.get(keyOf(title)) ?? { title, roles: [] };
    if (role && !row.roles.includes(role)) row.roles.push(role);
    rows.set(keyOf(title), row);
  };
  person.combined_credits.cast.forEach((c) => add('Acting', c, c.character ?? ''));
  person.combined_credits.crew.forEach((c) => add(c.department ?? 'Crew', c, c.job ?? ''));

  return [...departments]
    .map(([name, rows]) => ({
      name,
      // Undated work is unreleased, so it belongs at the top.
      rows: [...rows.values()].sort((a, b) => (b.title.date || '9999').localeCompare(a.title.date || '9999')),
    }))
    .sort((a, b) =>
      Number(b.name === person.known_for_department) - Number(a.name === person.known_for_department)
      || b.rows.length - a.rows.length);
}

const TALK_AND_NEWS = [10767, 10763, 10764];

/** Best-known work: widely voted titles, skipping talk-show appearances. */
const knownFor = (rows: FilmographyRow[]) =>
  rows
    .map((r) => r.title)
    .filter((t) => t.poster && !t.genres.some((g) => TALK_AND_NEWS.includes(g)))
    .sort((a, b) => b.votes - a.votes)
    .slice(0, 12);

export function Component() {
  const { id } = useParams();
  return <PersonScreen key={id} id={Number(id)} />;
}

function PersonScreen({ id }: { id: number }) {
  const { data, error, retry } = useQuery(personDetail(id));
  useDocumentTitle(data?.name);
  return (
    <div className="page relative max-md:pt-20">
      <BackButton />
      {error ? (
        <div className="gutter"><ErrorMessage error={error} onRetry={retry} /></div>
      ) : data ? (
        <Profile person={data} />
      ) : (
        <ProfileSkeleton />
      )}
    </div>
  );
}

const HEADER = 'gutter grid grid-cols-[7.5rem_1fr] items-end gap-x-5 gap-y-5 md:grid-cols-[14rem_1fr] md:gap-x-10';

function Profile({ person }: { person: PersonDetail }) {
  const departments = filmography(person);
  const [selected, setSelected] = useState(departments[0]?.name ?? '');
  const [expanded, setExpanded] = useState(false);
  const rows = departments.find((d) => d.name === selected)?.rows ?? [];
  const highlights = knownFor(departments[0]?.rows ?? []);
  const long = person.biography.length > 420;

  return (
    <>
      <header className={HEADER}>
        <div className="md:row-span-2 md:self-start"><Portrait path={person.profile_path} name={person.name} size="h632" /></div>
        <div className="min-w-0">
          <h1 className="marquee-title text-[clamp(2.75rem,7vw,6rem)]">{person.name}</h1>
          <p className="mt-2 text-muted">{person.known_for_department}</p>
        </div>
        <div className="col-span-2 md:col-span-1 md:col-start-2 md:self-start">
          <p className="text-muted">
            {[
              person.birthday && `Born ${formatDate(person.birthday)}`,
              person.deathday && `died ${formatDate(person.deathday)}`,
              person.place_of_birth,
            ].filter(Boolean).join(', ')}
          </p>
          {person.biography && (
            <>
              <p className={`mt-3 max-w-[68ch] whitespace-pre-line ${long && !expanded ? 'line-clamp-5' : ''}`}>{person.biography}</p>
              {long && (
                <button className="min-h-11 font-semibold text-accent-text hover:underline" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                  {expanded ? 'Show less' : 'Read full biography'}
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {highlights.length > 0 && <TitleRail heading="Known for" titles={highlights} />}

      <section className="gutter mt-10 md:mt-14">
        <h2 className="heading">Filmography</h2>
        {departments.length === 0 && <p className="mt-3 text-muted">TMDB lists no credits yet.</p>}
        {departments.length > 1 && (
          <div className="mt-2">
            <Tabs
              label="Department"
              options={departments.map((d) => [d.name, `${d.name} ${d.rows.length}`] as const)}
              value={selected}
              onChange={setSelected}
            />
          </div>
        )}
        <ul className="mt-3 grid gap-x-10 lg:grid-cols-2" aria-label={plural(rows.length, 'credit')}>
          {rows.map(({ title, roles }) => (
            <li key={keyOf(title)} className="border-b border-line">
              <Link to={pathOf(title)} state={{ title }} viewTransition className="flex min-h-19 items-center gap-4 py-2 hover:text-accent-text">
                <span className="w-11 flex-none text-muted tabular-nums">{yearOf(title.date) || 'TBA'}</span>
                <span className="h-15 w-10 flex-none overflow-hidden rounded bg-raised">
                  {title.poster && <img src={imageUrl(title.poster, 'w92')} alt="" loading="lazy" crossOrigin="anonymous" onError={hideBroken} className="size-full object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{title.title}</span>
                  <span className="block truncate text-base text-muted">{[title.type === 'tv' && 'TV', roles.join(', ')].filter(Boolean).join(', ')}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const ProfileSkeleton = () => (
  <div role="status" aria-label="Loading person">
    <div className={HEADER}>
      <div className="skeleton aspect-4/5 md:row-span-2" />
      <div><div className="skeleton h-[clamp(2.75rem,6vw,5rem)] w-4/5" /><div className="skeleton mt-3 h-5 w-24" /></div>
      <div className="col-span-2 md:col-span-1 md:col-start-2 md:self-start"><div className="skeleton h-5 w-64" /><div className="skeleton mt-4 h-32 max-w-[68ch]" /></div>
    </div>
    <TitleRail heading="Known for" titles={undefined} />
  </div>
);
