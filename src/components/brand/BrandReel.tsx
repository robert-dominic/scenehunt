import { useFestive } from '../../hooks/useFestive';
import { SantaHat } from './SantaHat';

function Reel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g className="reel">
      <circle cx={cx} cy={cy} r={r} fill="var(--accent)" />
      <circle cx={cx} cy={cy} r={r * 0.86} fill="none" stroke="#62d391" strokeWidth={r * 0.05} opacity=".55" />
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return <circle key={i} cx={cx + Math.cos(a) * r * 0.5} cy={cy + Math.sin(a) * r * 0.5} r={r * 0.2} fill="var(--bg)" />;
      })}
      <circle cx={cx} cy={cy} r={r * 0.1} fill="#f5c542" />
    </g>
  );
}

function Camera({ festive }: { festive: boolean }) {
  return (
    <svg viewBox="0 0 480 400" className="camera w-[78%] overflow-visible">
      <Reel cx={150} cy={102} r={86} />
      <Reel cx={304} cy={130} r={58} />
      <path d="M352 268l74-46q14-8 14 8v108q0 16-14 8l-74-46z" fill="var(--accent)" />
      <path d="M426 222q14-8 14 8v108q0 16-14 8z" fill="#62d391" />
      <path d="M44 240l-26-12q-6-2-6 5v54q0 7 6 5l26-12z" fill="var(--accent)" />
      <rect x="56" y="196" width="288" height="180" rx="24" fill="#2a9352" />
      {/* The body carries the logo's film frames. */}
      <rect x="142" y="222" width="116" height="58" rx="8" fill="var(--bg)" />
      <rect x="142" y="292" width="116" height="58" rx="8" fill="var(--bg)" />
      {[0, 1, 2, 3].flatMap((i) => [86, 286].map((x) => (
        <rect key={`${x}-${i}`} x={x} y={223 + i * 34} width="28" height="22" rx="5" fill="var(--bg)" />
      )))}
      <circle cx="200" cy="321" r="9" fill="#ff5a4f" className="twinkle" />
      {festive && <SantaHat transform="translate(48 -62) rotate(-14 60 60) scale(11)" />}
    </svg>
  );
}

const SCENES = [
  // Dunes at sunset
  <g key="dunes"><path fill="#e8863a" d="M0 0h60v100H0z" /><circle cx="40" cy="34" r="12" fill="#ffe3a1" /><path fill="#6f2d1f" d="M0 66q18-16 34-2t26-6v42H0z" /></g>,
  // City at night
  <g key="city"><path fill="#173a5e" d="M0 0h60v100H0z" /><circle cx="17" cy="22" r="8" fill="#f4f1de" /><path fill="#0b1c2f" d="M0 100V58h14V44h14v22h8V30h14v24h10v46z" /><path fill="#f5c542" d="M18 52h4v5h-4zM40 40h4v5h-4zM40 54h4v5h-4zM5 68h4v5H5z" /></g>,
  // Ringed planet
  <g key="space"><path fill="#120d2b" d="M0 0h60v100H0z" /><circle cx="30" cy="50" r="16" fill="#62d391" /><ellipse cx="30" cy="51" rx="26" ry="5" fill="none" stroke="#f5c542" strokeWidth="3" transform="rotate(-16 30 51)" /><path fill="#fff" d="M10 18h2v2h-2zM46 14h2v2h-2zM50 82h2v2h-2zM14 84h2v2h-2z" /></g>,
];

const Letters = ({ text, from }: { text: string; from: number }) =>
  [...text].map((letter, i) => (
    <span key={i} className="brand-letter" style={{ animationDelay: `${(from + i) * 60}ms` }}>{letter}</span>
  ));

/** The U is a film gate: three scenes roll through before the letter lands. */
const FilmLetter = ({ order }: { order: number }) => (
  <span className="brand-letter" style={{ animationDelay: `${order * 60}ms` }}>
    <span className="film-letter relative mx-[0.02em] inline-block h-[0.76em] w-[0.41em] overflow-hidden rounded-[0.05em] align-baseline">
      <span className="film-strip absolute inset-x-0 top-0 block text-accent-text">
        <span className="grid h-[0.76em] place-items-center">U</span>
        {SCENES.map((scene, i) => (
          <svg key={i} viewBox="0 0 60 100" preserveAspectRatio="none" className="block h-[0.76em] w-full py-[0.015em]">{scene}</svg>
        ))}
        <span className="grid h-[0.76em] place-items-center">U</span>
      </span>
    </span>
  </span>
);

/** Decorative brand animation for the empty side of the settings page. */
export function BrandReel() {
  const festive = useFestive();
  return (
    <div aria-hidden className="@container flex w-full max-w-lg flex-col items-center gap-8 select-none">
      <Camera festive={festive} />
      <p className="flex overflow-hidden pt-[0.08em] font-display text-[25cqw] leading-[0.86] font-extrabold uppercase">
        <Letters text="Scene" from={0} />
        <Letters text="H" from={5} />
        <FilmLetter order={6} />
        <Letters text="nt" from={7} />
      </p>
    </div>
  );
}
