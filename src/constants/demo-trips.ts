import type { DriverTrip } from '@/types/trip';

// Fixed preview dates match the supplied design; no production trip data.
export const demoTripToday = '2026-12-21';

export const demoTrips: DriverTrip[] = [
  { id: 'demo-001', date: '2026-12-21', time: '10:24', service: 'YMo Bike', pickup: '12 Nguyễn Huệ, Quận 1', destination: '86 Lê Văn Sỹ, Quận 3', distanceKm: 5.6, fareAmount: '42000', status: 'completed', paymentMethod: 'card' },
  { id: 'demo-002', date: '2026-12-21', time: '09:37', service: 'YMo Bike', pickup: '215 Cộng Hòa, Quận Tân Bình', destination: '20 Trường Sơn, Quận 10', distanceKm: 4.9, fareAmount: '36000', status: 'completed', paymentMethod: 'wallet' },
  { id: 'demo-003', date: '2026-12-21', time: '08:55', service: 'YMo Bike', pickup: '7 Nguyễn Thị Minh Khai, Quận 1', destination: '136 Võ Thị Sáu, Quận 3', distanceKm: 2.1, fareAmount: '0', status: 'cancelled', paymentMethod: 'cash', cancellationReason: 'Khách hủy chuyến' },
  { id: 'demo-004', date: '2026-12-21', time: '07:48', service: 'YMo Bike', pickup: '60 Điện Biên Phủ, Quận Bình Thạnh', destination: '287 Xô Viết Nghệ Tĩnh, Quận Bình Thạnh', distanceKm: 7.2, fareAmount: '54000', status: 'completed', paymentMethod: 'cash' },
  { id: 'demo-005', date: '2026-12-20', time: '21:14', service: 'YMo Bike', pickup: '199 Lý Thường Kiệt, Quận 10', destination: '41 Thành Thái, Quận 10', distanceKm: 4.3, fareAmount: '33000', status: 'completed', paymentMethod: 'card' },
  { id: 'demo-006', date: '2026-12-20', time: '18:32', service: 'YMo Bike', pickup: '120 Nguyễn Trãi, Quận 1', destination: '35 Trần Hưng Đạo, Quận 5', distanceKm: 3.8, fareAmount: '29000', status: 'completed', paymentMethod: 'wallet' },
  { id: 'demo-007', date: '2026-12-20', time: '15:06', service: 'YMo Bike', pickup: '45 Pasteur, Quận 1', destination: '90 Nam Kỳ Khởi Nghĩa, Quận 3', distanceKm: 2.5, fareAmount: '0', status: 'cancelled', paymentMethod: 'card', cancellationReason: 'Khách hủy chuyến' },
];
