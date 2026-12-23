import type { DriverIconName } from '../components/driver/driver-icon';

export const driverSupportTopics: readonly {id: string; label: string; icon: DriverIconName; keywords: string}[] = [
  {id: 'trips', label: 'Chuyến xe', icon: 'car', keywords: 'chuyến đi đón khách điểm đến hủy chuyến'},
  {id: 'payments', label: 'Thu nhập và thanh toán', icon: 'coins', keywords: 'tiền cước ví thu nhập thanh toán'},
  {id: 'account', label: 'Tài khoản và hồ sơ', icon: 'user', keywords: 'tài khoản hồ sơ giấy tờ đăng nhập'},
  {id: 'app', label: 'Ứng dụng và nhận chuyến', icon: 'phone', keywords: 'ứng dụng nhận chuyến lỗi GPS định vị bản đồ'},
  {id: 'policies', label: 'Chính sách tài xế', icon: 'document', keywords: 'chính sách tài xế hợp đồng điều khoản'},
];

const normalize = (text: string) => text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

export function searchSupportTopics(query: string, translate: (text: string) => string = text => text) {
  const term = normalize(query);
  return driverSupportTopics.filter(topic => normalize(`${topic.label} ${translate(topic.label)} ${topic.keywords}`).includes(term));
}

export const driverSupportMessages = {
  chat: 'Kênh nhắn tin với đội ngũ hỗ trợ YMo sẽ được cập nhật sau.',
  call: 'Số điện thoại hỗ trợ tài xế YMo sẽ được cập nhật sau.',
  emergency: 'Kênh hỗ trợ khẩn cấp đang được chuẩn bị. Nếu đang gặp nguy hiểm, hãy liên hệ cơ quan khẩn cấp tại địa phương.',
  requests: 'Tính năng gửi và theo dõi yêu cầu hỗ trợ sẽ được cập nhật sau.',
  topic: 'Nội dung hướng dẫn cho chủ đề này sẽ được cập nhật sau.',
} as const;
