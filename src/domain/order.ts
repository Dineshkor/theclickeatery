// Order reference and WhatsApp order message.
// Pure TypeScript: no React or DOM imports.

import { formatINR } from './pricing';
import type { CartSummary } from './types';

const TIME_ZONE = 'Asia/Kolkata';

/** Reference alphabet without the look-alikes 0, O, 1, I and L. */
export const REFERENCE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const REFERENCE_SUFFIX_LENGTH = 3;

const hourMinuteFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  numberingSystem: 'latn',
});

const messageTimeFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

function pickIndex(random: () => number, length: number): number {
  const index = Math.floor(random() * length);
  if (!Number.isFinite(index) || index < 0) return 0;
  return Math.min(index, length - 1);
}

/**
 * Builds a short order reference `CE-HHMM-XXX` (Req 7.2).
 * `HHMM` is the 24-hour time in Asia/Kolkata; `XXX` comes from `REFERENCE_ALPHABET`.
 */
export function createOrderReference(now: Date, random: () => number): string {
  const parts = hourMinuteFormat.formatToParts(now);
  const hour = (parts.find((p) => p.type === 'hour')?.value ?? '0').padStart(2, '0');
  const minute = (parts.find((p) => p.type === 'minute')?.value ?? '0').padStart(2, '0');

  let suffix = '';
  for (let i = 0; i < REFERENCE_SUFFIX_LENGTH; i++) {
    suffix += REFERENCE_ALPHABET[pickIndex(random, REFERENCE_ALPHABET.length)];
  }
  return `CE-${hour}${minute}-${suffix}`;
}

export interface OrderInput {
  restaurantName: string;
  reference: string;
  placedAt: Date;
  table: string | null;
  summary: CartSummary;
  name: string | null;
  phone: string | null;
  notes: string | null;
}

/**
 * Removes WhatsApp formatting characters (* _ ~ `), collapses line breaks to spaces
 * and trims, so customer text cannot break the message layout.
 */
export function sanitizeText(value: string | null): string {
  if (value === null) return '';
  return value
    .replace(/[*_~`]/g, '')
    .replace(/\s*[\r\n]+\s*/g, ' ')
    .trim();
}

/** Builds the plain-text WhatsApp order message (Req 7.1, 7.8). */
export function buildOrderMessage(input: OrderInput): string {
  const { summary } = input;
  const table = sanitizeText(input.table);
  const name = sanitizeText(input.name);
  const phone = sanitizeText(input.phone);
  const notes = sanitizeText(input.notes);

  const lines: string[] = [
    `*New order - ${input.restaurantName}*`,
    `Order: ${input.reference}`,
    `Time: ${messageTimeFormat.format(input.placedAt)}`,
  ];
  if (table) lines.push(`Table: ${table}`);

  lines.push('');
  for (const line of summary.lines) {
    const variant = line.variantName ? ` (${line.variantName})` : '';
    const addOns = line.addOnNames.length > 0 ? ` + ${line.addOnNames.join(', ')}` : '';
    lines.push(`${line.quantity} x ${line.itemName}${variant}${addOns} = ${formatINR(line.lineTotal)}`);
  }

  lines.push('');
  const unit = summary.itemCount === 1 ? 'item' : 'items';
  lines.push(`*Total: ${formatINR(summary.orderTotal)}* (${summary.itemCount} ${unit})`);

  const customer: string[] = [];
  if (name) customer.push(`Name: ${name}`);
  if (phone) customer.push(`Phone: ${phone}`);
  if (notes) customer.push(`Note: ${notes}`);
  if (customer.length > 0) lines.push('', ...customer);

  return lines.join('\n');
}
