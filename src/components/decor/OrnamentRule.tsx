// Thin horizontal rule with a small centred ornament, like the leaf flourishes either side of
// "FOOD MENU" on the printed menu. The lines stretch to the container; the ornament keeps its
// shape. Colour comes from currentColor (normally text-brass). Decorative only.

import type { DecorProps } from './types';

export interface OrnamentRuleProps extends DecorProps {
  /** `leaf`: diamond flanked by two leaves (default). `diamond`: a single small diamond. */
  ornament?: 'leaf' | 'diamond';
}

function LeafOrnament() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 48 12"
      className="h-3 w-12 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path vectorEffect="non-scaling-stroke" d="M18 6 C 15 2.6, 10 2.6, 7 6 C 10 9.4, 15 9.4, 18 6 Z" />
      <path vectorEffect="non-scaling-stroke" d="M30 6 C 33 2.6, 38 2.6, 41 6 C 38 9.4, 33 9.4, 30 6 Z" />
      <path vectorEffect="non-scaling-stroke" d="M18 6 H7 M30 6 H41 M7 6 H1 M41 6 H47" />
      <path vectorEffect="non-scaling-stroke" fill="currentColor" d="M24 2.5 L27.5 6 L24 9.5 L20.5 6 Z" />
    </svg>
  );
}

function DiamondOrnament() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 12 12"
      className="h-2.5 w-2.5 shrink-0"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinejoin="round"
    >
      <path vectorEffect="non-scaling-stroke" d="M6 1.5 L10.5 6 L6 10.5 L1.5 6 Z" />
    </svg>
  );
}

export default function OrnamentRule({ className, ornament = 'leaf' }: OrnamentRuleProps) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-2 ${className ?? ''}`.trim()}>
      <span className="h-px flex-1 bg-current opacity-60" />
      {ornament === 'leaf' ? <LeafOrnament /> : <DiamondOrnament />}
      <span className="h-px flex-1 bg-current opacity-60" />
    </div>
  );
}
