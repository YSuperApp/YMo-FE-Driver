// UI preview only; these balances and movements are not an authenticated wallet ledger.
export const demoWallet = { available: 1486000, pendingWithdrawal: 300000, today: '2026-12-22' };

export type WalletTransaction = {
  id: string;
  date: string;
  time: string;
  kind: 'trip' | 'fee' | 'deposit' | 'withdrawal' | 'promotionRefund';
  amount: number;
  reference?: string;
  pending?: boolean;
};

export const demoWalletTransactions: readonly WalletTransaction[] = [
  { id: 'wallet-001', date: '2026-12-22', time: '09:24', kind: 'trip', amount: 42000, reference: '#YM1028' },
  { id: 'wallet-008', date: '2026-12-22', time: '09:24', kind: 'promotionRefund', amount: 10000, reference: '#YM1028' },
  { id: 'wallet-002', date: '2026-12-22', time: '09:10', kind: 'fee', amount: -8000, reference: '#YM1029' },
  { id: 'wallet-003', date: '2026-12-22', time: '08:30', kind: 'deposit', amount: 500000 },
  { id: 'wallet-004', date: '2026-12-22', time: '08:15', kind: 'withdrawal', amount: -300000, pending: true },
  { id: 'wallet-005', date: '2026-12-22', time: '07:52', kind: 'trip', amount: 65000, reference: '#YM1026' },
  { id: 'wallet-006', date: '2026-12-21', time: '18:42', kind: 'trip', amount: 38000, reference: '#YM1025' },
  { id: 'wallet-007', date: '2026-12-21', time: '18:42', kind: 'fee', amount: -7600, reference: '#YM1025' },
];
