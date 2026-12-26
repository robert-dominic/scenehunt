import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Clock, Search, TrendingUp, X } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '../../hooks/useQuery';
import { yearOf } from '../../lib/format';
import { hideBroken, imageUrl } from '../../lib/images';
import { toPerson, toTitle, toTitles } from '../../lib/parse';
import { search, trending } from '../../lib/tmdb';
import type { RawListItem } from '../../types/tmdb';
import { recordSearch, removeSearch, useRecentSearches } from '../../store/history';
import { pathOf } from '../../lib/paths';

interface Option {
  id: string;
  label: string;
  detail: string;
  image?: string | null;
  kind: 'result' | 'recent' | 'trending';
  run: () => void;
}

function useDebounced(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function describe(raw: RawListItem) {
  const title = toTitle(raw);
  if (title) {
    return {
      label: title.title,
      detail: [title.type === 'movie' ? 'Movie' : 'TV', yearOf(title.date)].filter(Boolean).join(', '),
      image: title.poster,
      path: pathOf(title),
      state: { title },
    };
  }
  const person = toPerson(raw);
  return { label: person.name, detail: person.department || 'Person', image: person.profile, path: `/person/${person.id}`, state: null };
}

/** Search field with live suggestions, following the ARIA combobox pattern. */
export function SearchBox() {
  const { pathname, key: locationKey } = useLocation();
  const [params] = useSearchParams();
  const query = pathname === '/search' ? params.get('q') ?? '' : '';
  // Remounting on navigation resets the field to whatever the URL says.
  return <SearchField key={`${locationKey}`} initial={query} />;
}

function SearchField({ initial }: { initial: string }) {
  const navigate = useNavigate();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const recent = useRecentSearches();

  const term = text.trim();
  const debounced = useDebounced(term, 250);
  const suggestions = useQuery(open && debounced ? search('multi', debounced) : null).data;
  const trend = useQuery(open && !term ? trending('all', 'day') : null).data;

  // "/" jumps to search from anywhere, as on most catalogue sites.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, select, textarea, dialog');
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (value: string) => {
    const q = value.trim();
    if (!q) return;
    recordSearch(q);
    setOpen(false);
    input.current?.blur();
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  let options: Option[];
  if (term) {
    options = (suggestions?.results ?? []).slice(0, 7).map((raw) => {
      const { label, detail, image, path, state } = describe(raw);
      return {
        id: `${raw.media_type}-${raw.id}`, label, detail, image, kind: 'result',
        run: () => {
          recordSearch(label);
          setOpen(false);
          navigate(path, { state, viewTransition: true });
        },
      };
    });
  } else {
    options = [
      ...recent.slice(0, 5).map((q): Option => ({ id: `recent-${q}`, label: q, detail: '', kind: 'recent', run: () => submit(q) })),
      ...toTitles(trend?.results ?? []).slice(0, 6).map((t): Option => ({
        id: `trend-${t.type}-${t.id}`, label: t.title, detail: '', kind: 'trending', run: () => submit(t.title),
      })),
    ];
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      // Position -1 is the text field itself.
      setActive((i) => ((i + 1 + step + options.length + 1) % (options.length + 1)) - 1);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const chosen = open ? options[active] : undefined;
    if (chosen) chosen.run();
    else submit(text);
  };

  const expanded = open && options.length > 0;
  const optionId = (i: number) => `${listId}-${i}`;

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      className="relative"
    >
      <Search size={19} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
      <input
        ref={input}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        role="combobox"
        aria-label="Search movies, shows and people"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
        placeholder="Movies, shows, people"
        value={text}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => { setText(e.target.value); setActive(-1); setOpen(true); }}
        onKeyDown={onKeyDown}
        className="field w-full px-11 placeholder:text-muted"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => { setText(''); setActive(-1); input.current?.focus(); }}
          className="icon-btn absolute top-0 right-0 text-muted"
        >
          <X size={19} />
        </button>
      )}
      <div
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-30 mt-2 max-h-[min(30rem,60dvh)] overflow-y-auto rounded-lg border border-line bg-surface p-1.5 shadow-xl shadow-black/30"
      >
        <ul id={listId} role="listbox" aria-label="Suggestions">
          {options.map((o, i) => (
            <li key={o.id} role="presentation">
              {o.kind !== 'result' && options[i - 1]?.kind !== o.kind && (
                <p role="presentation" className="px-3 pt-2 pb-1 text-base font-semibold text-muted">
                  {o.kind === 'recent' ? 'Recent searches' : 'Trending searches'}
                </p>
              )}
              <div className={`flex items-center rounded-md ${i === active ? 'bg-raised' : 'hover:bg-raised'}`}>
                <div
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === active}
                  // Keep focus in the field so the list does not close before the click lands.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={o.run}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 px-3 py-1.5"
                >
                  {o.kind === 'recent' && <Clock size={18} aria-hidden className="flex-none text-muted" />}
                  {o.kind === 'trending' && <TrendingUp size={18} aria-hidden className="flex-none text-muted" />}
                  {o.kind === 'result' && (
                    <span className="h-13 w-9 flex-none overflow-hidden rounded bg-raised">
                      {o.image && <img src={imageUrl(o.image, 'w92')} alt="" crossOrigin="anonymous" onError={hideBroken} className="size-full object-cover" />}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate font-medium">{o.label}</span>
                  {o.detail && <span className="flex-none text-base text-muted">{o.detail}</span>}
                </div>
                {o.kind === 'recent' && (
                  <button
                    type="button"
                    className="icon-btn text-muted"
                    aria-label={`Forget search: ${o.label}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => removeSearch(o.label)}
                  >
                    <X size={17} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </form>
  );
}
