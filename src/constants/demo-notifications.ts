export type DriverNotification = {
  id: string; date: string; time: string; read: boolean;
  kind: 'deposit' | 'trip' | 'withdrawal' | 'profile' | 'policy';
  title: string; body: string;
};

// Screen preview only; these events do not represent real wallet or trip operations.
export const demoNotificationToday = '2026-12-22';
export const demoNotifications: readonly DriverNotification[] = [
  { id: 'notice-001', date: '2026-12-22', time: '09:30', read: false, kind: 'deposit', title: 'Nạp tiền thành công', body: '500.000 đ đã được cộng vào ví của bạn.' },
  { id: 'notice-002', date: '2026-12-22', time: '09:24', read: false, kind: 'trip', title: 'Chuyến xe đã hoàn thành', body: 'Thu nhập chuyến #YM1028: 42.000 đ.' },
  { id: 'notice-003', date: '2026-12-22', time: '08:15', read: true, kind: 'withdrawal', title: 'Yêu cầu rút tiền đang xử lý', body: 'YMo đã tiếp nhận yêu cầu rút 300.000 đ.' },
  { id: 'notice-004', date: '2026-12-21', time: '16:20', read: true, kind: 'profile', title: 'Hồ sơ tài xế đã được duyệt', body: 'Bạn có thể bắt đầu nhận chuyến xe.' },
  { id: 'notice-005', date: '2026-12-21', time: '10:00', read: true, kind: 'policy', title: 'Cập nhật chính sách tài xế', body: 'Xem quy định mới dành cho đối tác YMo.' },
];
