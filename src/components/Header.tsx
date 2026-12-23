// Clean mobile-first restaurant header matching the reference scan-to-order UI:
// "Welcome to" + bold restaurant name, coral bell + Table badge, and accessible info sheet.

import { ConciergeBell, MapPin, Menu, MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { useOrder } from '../state/OrderContext';
import BottomSheet from './BottomSheet';
import Tagline from './Tagline';

export default function Header() {
  const { config, table } = useOrder();
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <>
      <header className="mx-auto w-full max-w-5xl px-4 pt-5 pb-2 sm:px-6 sm:pt-7">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-muted">Welcome to</p>
            <h1 className="mt-0.5 text-[1.8rem] leading-tight font-semibold tracking-tight break-words text-ink sm:text-3xl">
              {config.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {table !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-soft px-3 py-1 text-sm font-bold text-coral-text">
                  <ConciergeBell aria-hidden="true" className="size-4 text-coral-bright" strokeWidth={2.2} />
                  Table {table}
                </span>
              )}
              <p className="min-w-0 text-xs break-words text-muted sm:text-sm">
                <MapPin aria-hidden="true" className="mr-1 inline-block size-3.5 align-[-0.15em] text-coral-bright" />
                {config.address}
              </p>
            </div>
            <Tagline tagline={config.tagline} className="mt-1.5 text-left text-[11px] text-muted sm:text-xs" />
          </div>

          <button
            type="button"
            aria-label="Restaurant info"
            aria-expanded={infoOpen}
            onClick={() => setInfoOpen(true)}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-2xl bg-card text-coral shadow-card transition-transform duration-150 hover:bg-coral-soft active:scale-95"
          >
            <Menu aria-hidden="true" className="size-5" strokeWidth={2.4} />
          </button>
        </div>
      </header>

      <BottomSheet open={infoOpen} onClose={() => setInfoOpen(false)} title={config.name}>
        <div className="space-y-3 rounded-2xl bg-card p-4 text-sm text-ink shadow-card">
          <p className="flex items-start gap-2.5">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-coral" />
            <span>{config.address}</span>
          </p>
          {table !== null && (
            <p className="flex items-center gap-2.5 font-semibold text-coral-text">
              <ConciergeBell aria-hidden="true" className="size-4 shrink-0 text-coral-bright" />
              Ordering for Table {table}
            </p>
          )}
          <p className="text-muted">{config.tagline}</p>
        </div>

        <div className="mt-4 grid gap-2.5">
          <a
            href={`tel:${config.contactPhone}`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-coral px-5 text-sm font-bold text-white shadow-card transition-colors hover:bg-coral-hover"
          >
            <Phone aria-hidden="true" className="size-4" />
            Call {config.contactPhone}
          </a>
          <a
            href={`https://wa.me/${config.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-coral bg-card px-5 text-sm font-bold text-coral transition-colors hover:bg-coral-soft"
          >
            <MessageCircle aria-hidden="true" className="size-4" />
            Chat on WhatsApp
          </a>
        </div>
      </BottomSheet>
    </>
  );
}
