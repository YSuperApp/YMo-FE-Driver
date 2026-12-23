export const OFFER_LIFETIME_SECONDS = 20;

export function offerSecondsRemaining(expiresAt: string, now: number): number {
  const seconds = Math.ceil((Date.parse(expiresAt) - now) / 1000);
  return Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
}

export function splitOfferAddress(label: string): {title: string; address: string} {
  const comma = label.indexOf(',');
  return comma < 0 ? {title: label.trim(), address: ''}
    : {title: label.slice(0, comma).trim(), address: label.slice(comma + 1).trim()};
}
