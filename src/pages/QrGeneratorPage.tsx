import { useEffect, useId, useMemo, useState } from 'react';
import { ArrowLeft, Printer, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { QRCodeSVG } from 'qrcode.react';
import { buildTableUrls, MAX_TABLES, MIN_TABLES, validateTableCount } from '../domain/qr';
import { useOrder } from '../state/OrderContext';

const DEFAULT_START = '1';
const DEFAULT_END = '30';
// Pure black on pure white gives maximum contrast and avoids halftone dithering on printers,
// which helps older Android cameras and dim restaurant lighting lock onto the code quickly.
const QR_INK = '#000000';
const QR_PAPER = '#ffffff';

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

export default function QrGeneratorPage() {
  const { config } = useOrder();
  const [startInput, setStartInput] = useState(DEFAULT_START);
  const [endInput, setEndInput] = useState(DEFAULT_END);
  const startId = useId();
  const endId = useId();
  const errorId = useId();
  const urlNoteId = useId();

  useNoIndex(`QR codes – ${config.name}`);

  const startResult = validateTableCount(startInput);
  const endResult = validateTableCount(endInput);
  const rangeError = !startResult.ok
    ? startResult.error
    : !endResult.ok
      ? endResult.error
      : startResult.count > endResult.count
        ? 'Start table must be less than or equal to end table'
        : null;

  const isValid = rangeError === null && startResult.ok && endResult.ok;
  const startNum = startResult.ok ? startResult.count : 1;
  const endNum = endResult.ok ? endResult.count : 0;

  const tables = useMemo(() => {
    if (!isValid) return [];
    return buildTableUrls(config.siteUrl, endNum).slice(startNum - 1);
  }, [config.siteUrl, isValid, startNum, endNum]);

  const pageCount = Math.ceil(tables.length / 6);

  return (
    <main className="mx-auto max-w-5xl bg-paper px-4 py-8">
      <div className="no-print mx-auto max-w-2xl">
        <Link
          to="/"
          className="mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-bold text-coral shadow-card hover:bg-coral-soft"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to menu
        </Link>

        <p className="eyebrow break-words text-coral">{config.name}</p>
        <h1 className="mt-1 text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl">
          Table QR codes
        </h1>
        <p className="mt-2.5 text-sm text-muted">
          Print all 30 tables or only the 20 new ones (11–30) if tables 1–10 are already printed.
          Codes use pure black ink, a 4-module white quiet zone, and larger modules (50mm in print)
          for older Android cameras.
        </p>

        <div className="mt-6 rounded-3xl border border-line/80 bg-card p-5 shadow-card">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label htmlFor={startId} className="block text-sm font-bold text-ink">
                Start table
              </label>
              <input
                id={startId}
                type="number"
                inputMode="numeric"
                min={MIN_TABLES}
                max={MAX_TABLES}
                step={1}
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                aria-invalid={!isValid}
                aria-describedby={isValid ? urlNoteId : `${errorId} ${urlNoteId}`}
                className="mt-1.5 block min-h-12 w-28 rounded-2xl border border-line bg-paper px-4 text-base text-ink tabular focus:border-coral focus:bg-card focus:ring-2 focus:ring-coral/15 focus:outline-none aria-[invalid=true]:border-danger"
              />
            </div>

            <div>
              <label htmlFor={endId} className="block text-sm font-bold text-ink">
                Number of tables (end)
              </label>
              <input
                id={endId}
                type="number"
                inputMode="numeric"
                min={MIN_TABLES}
                max={MAX_TABLES}
                step={1}
                value={endInput}
                onChange={(e) => setEndInput(e.target.value)}
                aria-invalid={!isValid}
                aria-describedby={isValid ? urlNoteId : `${errorId} ${urlNoteId}`}
                className="mt-1.5 block min-h-12 w-28 rounded-2xl border border-line bg-paper px-4 text-base text-ink tabular focus:border-coral focus:bg-card focus:ring-2 focus:ring-coral/15 focus:outline-none aria-[invalid=true]:border-danger"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setStartInput('1');
                setEndInput('30');
              }}
              className={`min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                startInput === '1' && endInput === '30'
                  ? 'border-coral bg-coral text-white'
                  : 'border-line bg-paper text-ink hover:border-coral/50'
              }`}
            >
              All 1–30 (30 QR)
            </button>
            <button
              type="button"
              onClick={() => {
                setStartInput('11');
                setEndInput('30');
              }}
              className={`min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                startInput === '11' && endInput === '30'
                  ? 'border-coral bg-coral text-white'
                  : 'border-line bg-paper text-ink hover:border-coral/50'
              }`}
            >
              Only new 11–30 (20 QR)
            </button>
          </div>

          {rangeError !== null && (
            <p id={errorId} role="alert" className="mt-2 text-sm font-medium text-danger">
              {rangeError}
            </p>
          )}

          {isValid && (
            <p className="mt-3 text-sm font-semibold text-ink tabular">
              Showing Tables {startNum}–{endNum} ({tables.length} QR{' '}
              {tables.length === 1 ? 'code' : 'codes'} · {pageCount} A4{' '}
              {pageCount === 1 ? 'page' : 'pages'} at 2×3 per page)
            </p>
          )}

          <div
            id={urlNoteId}
            className="mt-4 flex gap-2.5 rounded-2xl border border-l-4 border-line border-l-coral bg-coral-soft/60 p-3 text-sm text-ink"
          >
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-coral" />
            <p>
              These codes open <span className="font-bold break-all text-ink">{config.siteUrl}</span>
              . Print at 100% scale on matte paper (glossy lamination causes glare on older phone
              cameras).
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            disabled={!isValid}
            className="mt-5 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-coral px-6 text-sm font-bold text-white shadow-card transition-colors duration-150 hover:bg-coral-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            <Printer aria-hidden="true" className="size-4.5" />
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
              className="qr-card relative flex flex-col items-center justify-center rounded-3xl border border-line bg-card px-5 pt-5 pb-6 text-center shadow-card print:h-full print:px-[4mm] print:py-[2.5mm]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 rounded-2xl border border-coral/35 print:inset-[1.5mm]"
              />
              <p className="text-lg leading-tight font-bold tracking-tight break-words text-coral print:text-[11pt]">
                {config.name}
              </p>
              {/* Pure white borderless area + ISO 4-module quiet zone for legacy QR scanners. */}
              <div className="mt-3 bg-white p-1 print:mt-[1.5mm] print:p-0">
                <QRCodeSVG
                  value={url}
                  size={256}
                  level="L"
                  marginSize={4}
                  fgColor={QR_INK}
                  bgColor={QR_PAPER}
                  title={`QR code for table ${table}`}
                  aria-label={`QR code for table ${table}`}
                  role="img"
                  style={{ shapeRendering: 'crispEdges' }}
                  className="block h-auto w-52 max-w-full print:size-[50mm]"
                />
              </div>
              <h2 className="mt-2.5 text-2xl leading-none font-bold tracking-tight text-ink print:mt-[1.5mm] print:text-[14pt]">
                Table {table}
              </h2>
              <p className="eyebrow mt-1.5 text-muted print:mt-[1mm] print:text-[6.5pt]">
                Scan to view menu &amp; order
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-muted print:text-[5.5pt]">
                Use Camera or Google Lens
              </p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
