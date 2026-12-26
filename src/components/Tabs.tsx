import { useEffect, useRef } from 'react';

interface TabsProps<T extends string> {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}

/** A single-choice row of buttons. Scrolls sideways when it runs out of room. */
export function Tabs<T extends string>({ label, options, value, onChange }: TabsProps<T>) {
  const row = useRef<HTMLDivElement>(null);

  // Keeps the chosen tab in view on narrow screens without moving the page.
  useEffect(() => {
    const el = row.current;
    const tab = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && tab) el.scrollLeft = tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2;
  }, [value]);

  return (
    <div ref={row} role="group" aria-label={label} className="relative -mx-1 flex max-w-full gap-1 overflow-x-auto p-1 [scrollbar-width:none]">
      {options.map(([id, text]) => (
        <button
          key={id}
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className="btn flex-none px-3 not-aria-pressed:text-muted not-aria-pressed:hover:text-ink md:px-4"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
