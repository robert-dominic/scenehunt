import { useFestive } from '../../hooks/useFestive';
import { SantaHat } from './SantaHat';

const FILM =
  'M2.25 0A2.25 2.25 0 000 2.25v11.5A2.25 2.25 0 002.25 16h11.5A2.25 2.25 0 0016 13.75V2.25A2.25 2.25 0 0013.75 0H2.25zM14.5 3.5V2.25a.75.75 0 00-.75-.75H12.5v2h2zm-2 1.5h2v2h-2V5zM11 1.5H5V7h6V1.5zm3.5 7v2h-2v-2h2zm0 3.5h-2v2.5h1.25a.75.75 0 00.75-.75V12zM11 8.5v6H5v-6h6zM1.5 12v1.75c0 .414.336.75.75.75H3.5V12h-2zm2-1.5h-2v-2h2v2zM1.5 7V5h2v2h-2zm0-3.5h2v-2H2.25a.75.75 0 00-.75.75V3.5z';

/** The sprocket holes, clockwise from top left. In December they become fairy lights. */
const HOLES = [[1.5, 1.5], [12.5, 1.5], [12.5, 5], [12.5, 8.5], [12.5, 12], [1.5, 12], [1.5, 8.5], [1.5, 5]] as const;
const BULBS = ['#ff5a4f', '#ffd166', '#fff4dc'];

export function LogoMark({ size }: { size: number }) {
  const festive = useFestive();
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden className="flex-none overflow-visible">
      <path fill="#2a9352" fillRule="evenodd" clipRule="evenodd" d={FILM} />
      {festive && (
        <>
          {HOLES.map(([x, y], i) => (
            <rect
              key={i} x={x + 0.1} y={y + 0.1} width={1.8} height={1.8} rx={0.9}
              fill={BULBS[i % BULBS.length]} className="twinkle" style={{ animationDelay: `${(i % 4) * -0.7}s` }}
            />
          ))}
          <SantaHat transform="translate(-3.4 -6.6) rotate(-16 6 6)" />
        </>
      )}
    </svg>
  );
}
