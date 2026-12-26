// UI input limit only. Payment limits must come from the payment API when it is connected.
export function parseTopUpAmount(input: string): number | null {
  if (!/^\d{1,9}$/.test(input)) return null;
  const amount = Number(input);
  return amount >= 2000 ? amount : null;
}

export function remainingPaymentSeconds(expiresAt: string | null | undefined, now: number): number | null {
  const deadline = expiresAt ? Date.parse(expiresAt) : NaN;
  return Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
}

export function formatPaymentCountdown(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

// Display names only; transfer instructions always come from the verified payment response.
// BIN reference: https://www.vietqr.io/api-bank/demo (2026-12-26).
const bankNames: Record<string, string> = {
  '970400': 'SaigonBank', '970403': 'Sacombank', '970405': 'Agribank', '970406': 'Vikki',
  '970407': 'Techcombank', '970408': 'GPBank', '970409': 'BacABank', '970410': 'Standard Chartered',
  '970412': 'PVcomBank', '970414': 'MBV', '970415': 'VietinBank', '970416': 'ACB',
  '970418': 'BIDV', '970419': 'NCB', '970421': 'VRB', '970422': 'MBBank', '970423': 'TPBank',
  '970424': 'ShinhanBank', '970425': 'ABBANK', '970426': 'MSB', '970427': 'VietABank',
  '970428': 'NamABank', '970429': 'SCB', '970430': 'PGBank', '970431': 'Eximbank',
  '970432': 'VPBank', '970433': 'VietBank', '970434': 'IndovinaBank', '970436': 'Vietcombank',
  '970437': 'HDBank', '970438': 'BaoVietBank', '970439': 'PublicBank', '970440': 'SeABank',
  '970441': 'VIB', '970442': 'HongLeong', '970443': 'SHB', '970446': 'COOPBANK',
  '970448': 'OCB', '970449': 'LPBank', '970452': 'KienLongBank', '970457': 'Woori',
};
export function topUpBankName(bin: string): string {return bankNames[bin] ?? `BIN ${bin}`;}
