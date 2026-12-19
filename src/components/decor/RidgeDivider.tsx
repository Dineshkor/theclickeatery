// Wide, soft mountain-ridge silhouette for the bottom edge of the hero band.
// Filled with currentColor (normally text-paper so the hero fades into the page) and
// stretched to the container width. A paler back ridge adds depth. Decorative only.

import type { DecorProps } from './types';

export default function RidgeDivider({ className }: DecorProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className={className}
      fill="currentColor"
    >
      <path
        opacity="0.35"
        d="M0 80 V40 C 90 26, 170 10, 260 18 C 340 25, 390 6, 470 4 C 560 2, 620 26, 700 30 C 780 34, 840 12, 930 10 C 1020 8, 1080 28, 1160 30 C 1250 32, 1330 14, 1440 16 V80 Z"
      />
      <path d="M0 80 V48 C 120 34, 200 22, 300 32 C 380 40, 430 24, 520 18 C 600 12, 680 32, 760 40 C 840 48, 900 28, 980 24 C 1060 20, 1120 36, 1200 42 C 1280 48, 1360 34, 1440 30 V80 Z" />
    </svg>
  );
}
