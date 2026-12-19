// Restaurant hero: pine band with grain, brass mountain line art, name, tagline, address and the
// table badge (Req 1.4, 1.5). All text comes from Restaurant_Config via OrderContext.
// The bottom edge is a paper-coloured ridge so the band melts into the page.

import { MapPin } from 'lucide-react';
import { useOrder } from '../state/OrderContext';
import { MountainArt, OrnamentRule, PineSprig, RidgeDivider } from './decor';
import Tagline from './Tagline';

export default function Header() {
  const { config, table } = useOrder();

  return (
    // Worst-case text pair on this band is brass-light on the forest glow: 5.3:1.
    // Address is paper at 80% opacity: about 9.0:1 on pine and 6.4:1 on forest.
    <header className="grain bg-pine bg-[radial-gradient(ellipse_90%_70%_at_50%_0%,rgb(31_77_51/0.85),transparent_75%)] text-paper [--grain-opacity:0.12]">
      <div className="relative mx-auto w-full max-w-2xl px-4 pt-8 pb-2 text-center sm:pt-10">
        <PineSprig className="absolute top-6 left-3 size-8 text-brass/70 sm:left-6" />
        <PineSprig className="absolute top-6 right-3 size-8 -scale-x-100 text-brass/70 sm:right-6" />

        <div className="flex justify-center">
          <MountainArt className="h-14 w-30 text-brass sm:h-16 sm:w-34" />
        </div>

        <h1 className="mt-3 font-serif text-4xl leading-[1.05] font-semibold tracking-tight break-words text-paper sm:text-5xl">
          {config.name}
        </h1>

        <OrnamentRule className="mx-auto mt-3 w-44 text-brass" />

        <Tagline tagline={config.tagline} className="mt-3 text-brass-light" />

        {/* Pin is inline so it stays next to the first word when the centred address wraps. */}
        <p className="mt-3 text-sm break-words text-paper/80">
          <MapPin aria-hidden="true" className="mr-1.5 inline-block size-4 align-[-0.2em] text-brass" />
          {config.address}
        </p>

        {table !== null && (
          <p className="mt-4 flex justify-center">
            <span className="eyebrow inline-flex items-center rounded-full border border-brass-light/70 bg-pine/60 px-4 py-1.5 text-brass-light">
              Table {table}
            </span>
          </p>
        )}
      </div>
      <RidgeDivider className="-mb-px block h-8 w-full text-paper sm:h-12" />
    </header>
  );
}
