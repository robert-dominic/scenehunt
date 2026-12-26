import type { ReactNode } from 'react';
import type { MediaType } from '../../types/tmdb';
import { countFilters, FILTER_LANGUAGES, YEAR_OPTIONS, type Filters } from '../../lib/filters';
import { genreList } from '../../lib/genres';
import { languageName } from '../../lib/format';

interface FilterBarProps {
  filters: Filters;
  type: MediaType | 'all';
  onChange: (patch: Record<string, string>) => void;
  /** Extra controls, such as a sort menu. */
  children?: ReactNode;
}

interface SelectProps {
  label: string;
  value: string;
  active?: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
}

export const Select = ({ label, value, active, onChange, children }: SelectProps) => (
  <select
    aria-label={label}
    className="field max-w-56 flex-none"
    value={value}
    data-active={active}
    onChange={(e) => onChange(e.target.value)}
  >
    {children}
  </select>
);

const RATINGS = [9, 8, 7, 6, 5];
const languages = FILTER_LANGUAGES
  .map((code) => [code, languageName(code)] as const)
  .sort((a, b) => a[1].localeCompare(b[1]));

export function FilterBar({ filters, type, onChange, children }: FilterBarProps) {
  return (
    <div role="group" aria-label="Filters" className="-mx-1 flex items-center gap-2 overflow-x-auto p-1 [scrollbar-width:none] md:flex-wrap">
      <Select label="Genre" value={String(filters.genre ?? '')} active={!!filters.genre} onChange={(genre) => onChange({ genre })}>
        <option value="">Any genre</option>
        {genreList(type).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </Select>
      <Select label="Year" value={filters.year} active={!!filters.year} onChange={(year) => onChange({ year })}>
        <option value="">Any year</option>
        <optgroup label="Year">{YEAR_OPTIONS.years.map((y) => <option key={y}>{y}</option>)}</optgroup>
        <optgroup label="Decade">{YEAR_OPTIONS.decades.map((d) => <option key={d}>{d}</option>)}</optgroup>
      </Select>
      <Select label="Minimum rating" value={String(filters.rating || '')} active={!!filters.rating} onChange={(rating) => onChange({ rating })}>
        <option value="">Any rating</option>
        {RATINGS.map((r) => <option key={r} value={r}>{r}+ out of 10</option>)}
      </Select>
      <Select label="Original language" value={filters.lang} active={!!filters.lang} onChange={(lang) => onChange({ lang })}>
        <option value="">Any language</option>
        {languages.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </Select>
      {children}
      {countFilters(filters) > 0 && (
        <button className="btn flex-none text-accent-text" onClick={() => onChange({ genre: '', year: '', rating: '', lang: '' })}>
          Clear filters
        </button>
      )}
    </div>
  );
}
