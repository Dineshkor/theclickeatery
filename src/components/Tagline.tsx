// The config tagline ("Good food • Great views • Better vibes") as small letter-spaced caps,
// with coral dots and non-breaking phrases so short phrases never orphan a single word.

import { Fragment } from 'react';

export default function Tagline({ tagline, className = '' }: { tagline: string; className?: string }) {
  const parts = tagline
    .split('•')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) return null;

  return (
    <p className={`eyebrow tracking-[0.09em] ${className}`.trim()}>
      {parts.map((part, i) => (
        <Fragment key={`${i}-${part}`}>
          {i > 0 && (
            <>
              {' '}
              <span aria-hidden="true" className="mx-1.5 inline-block size-1 rounded-full bg-coral-bright align-middle" />{' '}
            </>
          )}
          <span className="whitespace-nowrap">{part}</span>
        </Fragment>
      ))}
    </p>
  );
}
