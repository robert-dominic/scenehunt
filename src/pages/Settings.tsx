import { useRef, useState, type ReactNode } from 'react';
import { InstallCard } from '../components/settings/InstallCard';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/browse/FilterBar';
import { BrandReel } from '../components/brand/BrandReel';
import { ReleaseAlerts } from '../components/settings/ReleaseAlerts';
import { Tabs } from '../components/ui/Tabs';
import { Toggle } from '../components/ui/Toggle';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { downloadLibrary, readBackup } from '../lib/backup';
import { plural, regionName } from '../lib/format';
import { isChristmas } from '../lib/season';
import { clearSearches, clearViews, useRecentSearches, useRecentViews } from '../store/history';
import type { Library } from '../types/library';
import { clearLibrary, importLibrary, useLibrary } from '../store/library';
import { LANGUAGES, REGIONS, updateSettings, useSettings } from '../store/settings';
import { toast } from '../store/toast';

const THEMES = [['light', 'Light'], ['dark', 'Dark'], ['system', 'Device']] as const;
const regions = REGIONS.map((code) => [code, regionName(code)] as const).sort((a, b) => a[1].localeCompare(b[1]));

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-10">
    <h2 className="heading">{title}</h2>
    <div className="mt-2 divide-y divide-line border-y border-line">{children}</div>
  </section>
);

const Row = ({ label, help, children }: { label: string; help?: string; children: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
    <div className="min-w-48 flex-1">
      <p className="font-semibold">{label}</p>
      {help && <p className="text-base text-muted">{help}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

export function Component() {
  useDocumentTitle('Settings');
  const settings = useSettings();
  return (
    <div className="page gutter lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:grid-cols-[minmax(0,44rem)_minmax(0,1fr)] lg:gap-14 xl:gap-24">
      <div>
        <h1 className="page-title">Settings</h1>
        <InstallCard />
        <Section title="Appearance">
          <Row label="Theme">
            <Tabs label="Theme" options={THEMES} value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
          </Row>
          <Toggle label="Rotate the spotlight" help="Moves through trending titles on the home screen."
            checked={settings.rotateSpotlight} onChange={(rotateSpotlight) => updateSettings({ rotateSpotlight })} />
          {isChristmas && (
            <Toggle label="Christmas look" help="Snow, lights and a hat on the logo until New Year."
              checked={settings.festive} onChange={(festive) => updateSettings({ festive })} />
          )}
        </Section>
        <Section title="Notifications"><ReleaseAlerts /></Section>
        <Section title="Content">
          <Row label="Region" help="Sets streaming services, cinema dates and age ratings.">
            <Select label="Region" value={settings.region} onChange={(region) => updateSettings({ region })}>
              {regions.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </Select>
          </Row>
          <Row label="Title language" help="Used for titles and synopses where TMDB has a translation.">
            <Select label="Title language" value={settings.language} onChange={(language) => updateSettings({ language })}>
              {LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </Select>
          </Row>
          <Toggle label="Hide what I have watched" help="Removes watched titles from home and browse."
            checked={settings.hideWatched} onChange={(hideWatched) => updateSettings({ hideWatched })} />
        </Section>
        <DataSection />
        <About />
      </div>
      <div className="hidden lg:block">
        <div className="sticky top-26 grid min-h-[calc(100dvh-13rem)] place-items-center"><BrandReel /></div>
      </div>
    </div>
  );
}

function DataSection() {
  const library = useLibrary();
  const count = Object.keys(library).length;
  const views = useRecentViews().length;
  const searches = useRecentSearches().length;
  const file = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<Library | null>(null);
  const [confirming, setConfirming] = useState(false);

  const onFile = async (chosen: File | undefined) => {
    if (!chosen) return;
    const parsed = await readBackup(chosen);
    if (!parsed) toast('That file is not a SceneHunt library export.', { tone: 'error' });
    else if (!Object.keys(parsed).length) toast('That export has no titles in it.', { tone: 'error' });
    else setIncoming(parsed);
  };
  const finishImport = (mode: 'merge' | 'replace') => {
    if (!incoming) return;
    importLibrary(incoming, mode);
    toast(`Imported ${plural(Object.keys(incoming).length, 'title')}`);
    setIncoming(null);
  };

  return (
    <Section title="Your data">
      <Row label="Back up your library" help={`${plural(count, 'title')} stored on this device only.`}>
        <button className="btn btn-quiet" disabled={!count} onClick={() => { downloadLibrary(library); toast('Library exported'); }}>Export JSON</button>
        <button className="btn btn-quiet" onClick={() => file.current?.click()}>Import JSON</button>
        <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Library file"
          onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
      </Row>
      <Row label="Browsing history" help={`${plural(views, 'recent view')}, ${plural(searches, 'recent search', 'recent searches')}.`}>
        <button className="btn btn-quiet" disabled={!views && !searches} onClick={() => { clearViews(); clearSearches(); toast('History cleared'); }}>Clear history</button>
      </Row>
      <Row label="Delete library" help="Removes every favourite, watchlist entry, watched mark and rating.">
        <button className="btn btn-danger" disabled={!count} onClick={() => setConfirming(true)}>Delete library</button>
      </Row>

      {incoming && (
        <Modal title="Import library" onClose={() => setIncoming(null)}>
          <div className="px-5 pb-5">
            <p>
              This file holds {plural(Object.keys(incoming).length, 'title')}. Merging keeps everything you have and adds what is missing.
              {count > 0 && ` Replacing deletes your current ${plural(count, 'title')} first.`}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn btn-primary" onClick={() => finishImport('merge')}>Merge</button>
              {count > 0 && <button className="btn btn-danger" onClick={() => finishImport('replace')}>Replace</button>}
              <button className="btn btn-quiet" onClick={() => setIncoming(null)}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}
      {confirming && (
        <Modal title="Delete library?" onClose={() => setConfirming(false)}>
          <div className="px-5 pb-5">
            <p>All {plural(count, 'title')} will be deleted from this device. This cannot be undone, so export a backup first if you might want them.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn btn-danger" onClick={() => { clearLibrary(); setConfirming(false); toast('Library deleted'); }}>Delete library</button>
              <button className="btn btn-quiet" onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}
    </Section>
  );
}

const About = () => (
  <section className="mt-10">
    <h2 className="heading">Credits</h2>
    <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center">
      <img src="/tmdb-logo.svg" alt="The Movie Database (TMDB)" width={170} height={22} />
    </a>
    <p className="mt-1 text-muted">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    <p className="mt-1 text-muted">
      Streaming availability is provided by <a className="underline underline-offset-4" href="https://www.justwatch.com" target="_blank" rel="noreferrer">JustWatch</a>.
    </p>
  </section>
);
