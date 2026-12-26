import { useState } from 'react';
import { Star } from 'lucide-react';

interface RatingInputProps {
  value: number | undefined;
  onChange: (rating: number | undefined) => void;
}

/** Ten stars backed by native radio buttons, so arrow keys just work. */
export function RatingInput({ value, onChange }: RatingInputProps) {
  const [preview, setPreview] = useState<number>();
  const shown = preview ?? value ?? 0;
  return (
    <fieldset>
      <legend className="heading">Your rating</legend>
      <div className="mt-2 flex flex-wrap items-center gap-x-4">
        <div className="-ml-1 flex" onPointerLeave={() => setPreview(undefined)}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <label
              key={n}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPreview(n); }}
              className="grid h-11 w-[min(2.25rem,8.4vw)] cursor-pointer place-items-center rounded has-focus-visible:outline-2 has-focus-visible:outline-accent-text"
            >
              <input
                type="radio"
                name="rating"
                value={n}
                checked={value === n}
                onChange={() => onChange(n)}
                aria-label={`${n} out of 10`}
                className="sr-only"
              />
              <Star size={25} aria-hidden className={n <= shown ? 'fill-star text-star' : 'text-muted'} />
            </label>
          ))}
        </div>
        <p className="min-h-11 content-center text-muted">
          {shown ? <><strong className="text-ink">{shown}</strong>/10</> : 'Not rated yet'}
        </p>
        {value !== undefined && (
          <button className="min-h-11 font-semibold text-accent-text hover:underline" onClick={() => onChange(undefined)}>
            Remove
          </button>
        )}
      </div>
    </fieldset>
  );
}
