import { useSearchParams } from 'react-router-dom';

/** Screen state kept in the URL, so filters survive sharing, reloads and Back. */
export function useUrlState() {
  const [params, setParams] = useSearchParams();
  const patch = (changes: Record<string, string>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  return [params, patch] as const;
}

export const oneOf = <T extends string>(value: string | null, options: readonly T[], fallback: T) =>
  options.find((o) => o === value) ?? fallback;
