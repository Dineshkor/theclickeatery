// The config tagline ("Good food • Great views • Better vibes") as small letter-spaced caps,
// with the bullets replaced by decorative brass dots. Text colour comes from `className`.

import { Fragment } from 'react';

export default function Tagline({ tagline, className = '' }: { tagline: string; className?: string }) {
  const parts = tagline
    .split('•')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0) return null;

  return (
    <p className={`eyebrow ${className}`.trim()}>
      {parts.map((part, i) => (
        <Fragment key={`${i}-${part}`}>
          {i > 0 && (
            <>
              {' '}
              <span aria-hidden="true" className="mx-2 inline-block size-1 rounded-full bg-brass align-middle" />{' '}
            </>
          )}
          {part}
        </Fragment>
      ))}
    </p>
  );
}
