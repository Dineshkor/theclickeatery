// Mountain peak with a sun, two pines and a pair of birds, drawn as fine line art like the
// printed menu header. Decorative only. Strokes use currentColor (set the colour with a text-*
// class, for example text-brass) and stay the same width at any size.

import type { DecorProps } from './types';

/** Builds a three-tier pine silhouette outline standing on `baseY`. */
function pinePath(cx: number, baseY: number, height: number): string {
  const w = height * 0.38;
  const top = baseY - height;
  const bottom = baseY - height * 0.15;
  const span = bottom - top;
  const t1 = top + span * 0.38;
  const t2 = top + span * 0.7;
  const pts: [number, number][] = [
    [cx, top],
    [cx - w * 0.38, t1],
    [cx - w * 0.18, t1],
    [cx - w * 0.68, t2],
    [cx - w * 0.42, t2],
    [cx - w, bottom],
    [cx + w, bottom],
    [cx + w * 0.42, t2],
    [cx + w * 0.68, t2],
    [cx + w * 0.18, t1],
    [cx + w * 0.38, t1],
  ];
  const outline = pts
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  return `${outline} Z M${cx} ${bottom.toFixed(1)} V${baseY}`;
}

const SUN = { cx: 94, cy: 13, r: 4.5 };

/** Eight short rays around the sun, between radius 6.5 and 8.5. */
const SUN_RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  return {
    x1: +(SUN.cx + cos * 6.5).toFixed(2),
    y1: +(SUN.cy + sin * 6.5).toFixed(2),
    x2: +(SUN.cx + cos * 8.5).toFixed(2),
    y2: +(SUN.cy + sin * 8.5).toFixed(2),
  };
});

const PINES = [pinePath(12, 50, 24), pinePath(28, 50, 17)];

export default function MountainArt({ className }: DecorProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 56"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Mountain range with the main summit in the middle. */}
      <path
        vectorEffect="non-scaling-stroke"
        d="M36 50 L48 32 L54 38 L66 12 L82 32 L90 25 L110 50"
      />
      {/* Snow line on the main summit. */}
      <path
        vectorEffect="non-scaling-stroke"
        d="M62.3 20 L64.5 22.5 L67 19.5 L69.8 22.5 L72.4 20"
      />
      {/* Ridge shading on the shoulder peaks. */}
      <path vectorEffect="non-scaling-stroke" d="M48 32 L50 40 M90 25 L93 33" />
      {/* Sun and rays. */}
      <circle vectorEffect="non-scaling-stroke" cx={SUN.cx} cy={SUN.cy} r={SUN.r} />
      {SUN_RAYS.map((ray, i) => (
        <line key={i} vectorEffect="non-scaling-stroke" {...ray} />
      ))}
      {/* Two birds. */}
      <path
        vectorEffect="non-scaling-stroke"
        d="M38 16 q2 -2 4 0 q2 -2 4 0 M47 11 q1.5 -1.5 3 0 q1.5 -1.5 3 0"
      />
      {/* Pines in the foreground. */}
      {PINES.map((d, i) => (
        <path key={i} vectorEffect="non-scaling-stroke" d={d} />
      ))}
      {/* Ground line. */}
      <path vectorEffect="non-scaling-stroke" d="M2 50 H118" />
    </svg>
  );
}
