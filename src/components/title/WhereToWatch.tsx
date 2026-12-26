import type { Provider, RegionProviders } from '../../types/tmdb';
import { regionName } from '../../lib/format';
import { imageUrl } from '../../lib/images';

const GROUPS = [
  ['flatrate', 'Stream'], ['free', 'Free'], ['ads', 'Free with ads'], ['rent', 'Rent'], ['buy', 'Buy'],
] as const;

const Logos = ({ providers }: { providers: Provider[] }) => (
  <ul className="flex flex-wrap gap-2">
    {providers.map((p) => (
      <li key={p.provider_id}>
        <img
          src={imageUrl(p.logo_path, 'w92')}
          alt={p.provider_name}
          title={p.provider_name}
          width={44}
          height={44}
          loading="lazy"
          crossOrigin="anonymous"
          className="rounded-lg"
        />
      </li>
    ))}
  </ul>
);

export function WhereToWatch({ providers, region }: { providers: RegionProviders | undefined; region: string }) {
  const groups = GROUPS.flatMap(([key, label]) => {
    const list = providers?.[key];
    return list?.length ? [{ label, list }] : [];
  });
  return (
    <section>
      <h2 className="heading">Where to watch</h2>
      {groups.length === 0 ? (
        <p className="mt-3 text-muted">No listings in {regionName(region)}. You can change your region in Settings.</p>
      ) : (
        <>
          <dl className="mt-3 space-y-3">
            {groups.map(({ label, list }) => (
              <div key={label} className="flex gap-4">
                <dt className="w-24 flex-none pt-2 text-muted">{label}</dt>
                <dd><Logos providers={list} /></dd>
              </div>
            ))}
          </dl>
          <a href={providers!.link} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold text-accent-text hover:underline">
            See prices and links on TMDB
          </a>
        </>
      )}
      <p className="text-base text-muted">Availability in {regionName(region)}, data by JustWatch.</p>
    </section>
  );
}
