import type { CSSProperties } from 'react';
import { titleFit } from '../../lib/format';

/**
 * A title in poster lettering. `className` sets the font size and multiplies it by
 * --fit, so long titles get smaller type. Each word is an inline block, which moves
 * "Mis-Adventures" to the next line whole and only splits it when it cannot fit.
 */
export const MarqueeTitle = ({ as: Tag, title, className }: { as: 'h1' | 'h2'; title: string; className: string }) => (
  <Tag className={`marquee-title text-balance ${className}`} style={{ '--fit': titleFit(title) } as CSSProperties}>
    {title.split(' ').map((word, i) => (
      <span key={i}>{i > 0 && ' '}<span className="inline-block">{word}</span></span>
    ))}
  </Tag>
);
