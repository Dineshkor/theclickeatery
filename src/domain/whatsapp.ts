/** A WhatsApp number in international format: 10 to 15 ASCII digits, no "+" or separators. */
export const WHATSAPP_NUMBER_PATTERN = /^[0-9]{10,15}$/;

/** True when the number can be used in a wa.me link (Req 7.7). */
export function isValidWhatsAppNumber(n: string): boolean {
  return WHATSAPP_NUMBER_PATTERN.test(n);
}

/** Builds a click-to-chat link that opens WhatsApp with the message prefilled (Req 7.3). */
export function buildWhatsAppUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
