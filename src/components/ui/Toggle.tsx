import { useId } from 'react';

interface ToggleProps {
  label: string;
  help: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}

export function Toggle({ label, help, checked, disabled, onChange }: ToggleProps) {
  const id = useId();
  return (
    <label className={`flex min-h-11 items-center justify-between gap-6 py-4 ${disabled ? '' : 'cursor-pointer'}`}>
      <span>
        <span className="block font-semibold">{label}</span>
        <span id={id} className="block text-base text-muted">{help}</span>
      </span>
      <input type="checkbox" role="switch" aria-describedby={id} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className="h-7 w-12 flex-none rounded-full bg-line p-0.5 transition-colors peer-checked:bg-accent peer-disabled:opacity-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-text peer-checked:[&>span]:translate-x-5">
        <span className="block size-6 rounded-full bg-white transition-transform duration-150 ease-out" />
      </span>
    </label>
  );
}
