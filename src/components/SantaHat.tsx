/** Drawn in a 16 by 10 box with the brim along the bottom. */
export const SantaHat = ({ transform }: { transform: string }) => (
  <g transform={transform}>
    <path fill="#d8322b" d="M1.7 7.6C2.6 3.6 5.2.7 8.6 1c2.9.2 4.7 2 5.5 4.3-1.5-.7-2.6-.7-3.5-.3.7 1 1.1 1.8 1.2 2.6z" />
    <path fill="#a81f1b" d="M10.6 5c.9-.4 2-.4 3.5.3-.5-1.3-1.2-2.4-2.3-3.2.1 1.2-.3 2.2-1.2 2.9z" />
    <rect x=".7" y="6.9" width="12" height="2.5" rx="1.25" fill="#fff" stroke="var(--line)" strokeWidth=".2" />
    <circle cx="14.3" cy="6" r="1.5" fill="#fff" stroke="var(--line)" strokeWidth=".2" />
  </g>
);
