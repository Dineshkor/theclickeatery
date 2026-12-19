import { useEffect, useId, useMemo, useState } from 'react';
import { Printer, TriangleAlert } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { MountainArt, OrnamentRule } from '../components/decor';
import { buildTableUrls, MAX_TABLES, MIN_TABLES, validateTableCount } from '../domain/qr';
import { useOrder } from '../state/OrderContext';

const DEFAULT_COUNT = '10';

/**
 * QR module colour: the pine token (#14301F, 14.3:1 on white), dark enough for any scanner.
 * QRCodeSVG writes it into SVG fill attributes, where CSS variables are not reliable.
 */
const QR_INK = '#14301f';
const QR_PAPER = '#ffffff';

/** Keeps the owner-only QR page out of search results (design.md: QrGeneratorPage). */
function useNoIndex(title: string) {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    const previousTitle = document.title;
    document.title = title;
    return () => {
      meta.remove();
      document.title = previousTitle;
    };
  }, [title]);
}

/**
 * Owner-only page at /qr that prints one QR code per table (Req 2.1 to 2.5).
 * No customer screen links here (Req 2.6).
 *
 * Each card is a small table tent. The `print:` sizes are in mm so six cards fit one A4 page
 * (index.css sets 85 mm rows): about 81 mm of content including the 44 mm code block.
 */
export default function QrGeneratorPage() {
  const { config } = useOrder();
  const [countInput, setCountInput] = useState(DEFAULT_COUNT);
  const inputId = useId();
  const errorId = useId();
  const urlNoteId = useId();

  useNoIndex(`QR codes – ${config.name}`);

  const result = validateTableCount(countInput);
  const count = result.ok ? result.count : 0;
  const tables = useMemo(
    () => (count > 0 ? buildTableUrls(config.siteUrl, count) : []),
    [config.siteUrl, count],
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="no-print mx-auto max-w-2xl">
        {/* Forest on paper 9.4:1; muted on paper 7.4:1. */}
        <p className="eyebrow break-words text-forest">{config.name}</p>
        <h1 className="mt-1.5 font-serif text-3xl leading-tight font-semibold tracking-tight text-forest sm:text-4xl">
          Table QR codes
        </h1>
        <OrnamentRule ornament="diamond" className="mt-3 w-24 text-brass" />
        <p className="mt-3 text-muted">
          Enter how many tables you have, check the codes below, then print them. Each code opens
          the menu with its table number filled in.
        </p>

        <div className="mt-6 rounded-2xl border border-line bg-card p-5 shadow-card">
          <label htmlFor={inputId} className="block font-medium text-ink">
            Number of tables
          </label>
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={MIN_TABLES}
            max={MAX_TABLES}
            step={1}
            value={countInput}
            onChange={(e) => setCountInput(e.target.value)}
            aria-invalid={!result.ok}
            aria-describedby={result.ok ? urlNoteId : `${errorId} ${urlNoteId}`}
            className="mt-1.5 block min-h-12 w-32 rounded-xl border border-line bg-paper/40 px-3.5 text-base text-ink tabular transition-[border-color,box-shadow,background-color] duration-200 focus:border-forest focus:bg-card focus:shadow-[0_0_0_4px_rgb(31_77_51/0.12)] focus:ring-1 focus:ring-forest focus:outline-none aria-[invalid=true]:border-danger"
          />
          {!result.ok && (
            <p id={errorId} role="alert" className="mt-1.5 text-sm font-medium text-danger">
              {result.error}
            </p>
          )}

          {/* Muted on paper-deep 6.5:1, ink on paper-deep 13.5:1. */}
          <div
            id={urlNoteId}
            className="mt-5 flex gap-2.5 rounded-xl border border-l-4 border-line border-l-brass bg-paper-deep/70 p-3 text-sm text-muted"
          >
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-forest" />
            <p>
              These codes open <span className="font-bold break-all text-ink">{config.siteUrl}</span>
              . Make sure this matches your live Vercel address before printing.
            </p>
          </div>

          {/* White on pine 14.3:1, on forest (hover) 9.7:1. */}
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!result.ok}
            className="mt-5 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-pine px-6 font-bold text-white shadow-card transition-colors duration-200 hover:bg-forest disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:bg-pine"
          >
            <Printer aria-hidden="true" className="size-5 text-brass-light" />
            Print QR codes
          </button>
        </div>
      </div>

      {tables.length > 0 && (
        <section
          aria-label="QR codes"
          className="print-area qr-grid mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {tables.map(({ table, url }) => (
            <article
              key={table}
              className="qr-card relative flex flex-col items-center justify-center rounded-2xl border border-line bg-card px-6 pt-6 pb-7 text-center shadow-card print:h-full print:px-[5mm] print:py-[3.5mm]"
            >
              {/* Inner brass hairline: the second line of the double border. Decorative only. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 rounded-xl border border-brass/70 print:inset-[2mm]"
              />
              <MountainArt className="h-9 w-20 text-forest print:h-[5mm] print:w-auto" />
              {/* Forest on white 9.7:1. */}
              <p className="mt-2 font-serif text-xl leading-tight font-semibold tracking-tight break-words text-forest print:mt-[1mm] print:text-[14pt]">
                {config.name}
              </p>
              <OrnamentRule className="mt-2 w-36 text-brass print:mt-[1mm] print:w-[34mm]" />
              {/* White quiet zone around the code (marginSize plus padding) for reliable scanning. */}
              <div className="mt-4 rounded-lg bg-white p-2 ring-1 ring-line print:mt-[2mm] print:rounded-[1mm] print:p-[1mm]">
                <QRCodeSVG
                  value={url}
                  size={200}
                  level="M"
                  marginSize={2}
                  fgColor={QR_INK}
                  bgColor={QR_PAPER}
                  title={`QR code for table ${table}`}
                  aria-label={`QR code for table ${table}`}
                  role="img"
                  className="block h-auto max-w-full print:size-[42mm]"
                />
              </div>
              {/* Ink on white 16.6:1. */}
              <h2 className="mt-4 font-serif text-3xl leading-none font-semibold tracking-tight text-ink print:mt-[1.5mm] print:text-[18pt]">
                Table {table}
              </h2>
              {/* Muted on white 7.7:1. */}
              <p className="eyebrow mt-2 text-muted print:mt-[1mm] print:text-[7pt]">
                Scan to view the menu &amp; order
              </p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
