/** Fixed layout from a small hash, so flakes do not jump between renders. */
const FLAKES = Array.from({ length: 28 }, (_, i) => {
  const at = (n: number) => ((i * n) % 97) / 97;
  return {
    left: `${at(37) * 100}%`,
    width: 3 + at(53) * 5,
    opacity: 0.35 + at(29) * 0.5,
    animationDuration: `${9 + at(61) * 9}s`,
    animationDelay: `${-at(43) * 18}s`,
  };
});

/** Gentle snowfall filling its positioned parent. */
export const Snow = () => (
  <div aria-hidden className="snow pointer-events-none absolute inset-0 overflow-hidden">
    {FLAKES.map((style, i) => (
      // The wrapper is as tall as the scene, so 100% travels exactly its height.
      <span key={i} className="snow-fall absolute inset-y-0" style={{ left: style.left, animationDuration: style.animationDuration, animationDelay: style.animationDelay }}>
        <span className="block aspect-square rounded-full bg-white" style={{ width: style.width, opacity: style.opacity }} />
      </span>
    ))}
  </div>
);
