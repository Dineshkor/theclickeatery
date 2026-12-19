// Small pine sprig (curved stem with paired needles) for card and sheet corners.
// Drawn bottom-left to top-right; flip it with a CSS transform (e.g. -scale-x-100) for other
// corners. Strokes use currentColor. Decorative only.

import type { DecorProps } from './types';

/** Quadratic stem curve: start, control point, tip. */
const P0 = [5, 27] as const;
const C = [16, 17] as const;
const P2 = [27, 5] as const;
const STEM = `M${P0.join(' ')} Q${C.join(' ')} ${P2.join(' ')}`;

/** Needle pairs anchored on the stem, angled toward the tip and shortening as they go. */
const NEEDLES = [
  [0.2, 6],
  [0.35, 5.5],
  [0.5, 5],
  [0.65, 4],
  [0.8, 3],
]
  .map(([t, len]) => {
    const u = 1 - t;
    const x = u * u * P0[0] + 2 * t * u * C[0] + t * t * P2[0];
    const y = u * u * P0[1] + 2 * t * u * C[1] + t * t * P2[1];
    // Tangent of the curve at t, normalised.
    const tx = 2 * u * (C[0] - P0[0]) + 2 * t * (P2[0] - C[0]);
    const ty = 2 * u * (C[1] - P0[1]) + 2 * t * (P2[1] - C[1]);
    const n = Math.hypot(tx, ty);
    const [dx, dy] = [tx / n, ty / n];
    // Each needle leans 0.6 toward the tip and 0.8 away from the stem on its side.
    const left = [x + (dy * 0.8 + dx * 0.6) * len, y + (-dx * 0.8 + dy * 0.6) * len];
    const right = [x + (-dy * 0.8 + dx * 0.6) * len, y + (dx * 0.8 + dy * 0.6) * len];
    const f = (v: number) => v.toFixed(1);
    return `M${f(x)} ${f(y)} L${f(left[0])} ${f(left[1])} M${f(x)} ${f(y)} L${f(right[0])} ${f(right[1])}`;
  })
  .join(' ');

export default function PineSprig({ className }: DecorProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path vectorEffect="non-scaling-stroke" d={STEM} />
      <path vectorEffect="non-scaling-stroke" d={NEEDLES} />
    </svg>
  );
}
