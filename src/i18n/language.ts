import { english } from './english.ts';

export type Language = 'vi' | 'en';
export function parseLanguagePreference(raw?: string | null): Language {
  try { return JSON.parse(raw || '{}')?.language === 'en' ? 'en' : 'vi'; } catch { return 'vi'; }
}

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function englishText(text: string): string {
  if (Object.hasOwn(english, text)) return english[text];
  const count = text.match(/^(\d+) (chuyến|lượt đánh giá|giấy tờ đã được duyệt|chỗ)$/);
  if (count) {
    const amount = Number(count[1]);
    const unit = count[2] === 'chuyến' ? 'trip' : count[2] === 'lượt đánh giá' ? 'review' : count[2] === 'chỗ' ? 'seat' : 'approved document';
    return `${count[1]} ${unit}${amount === 1 ? '' : 's'}`;
  }
  const unread = text.match(/^Thông báo, (\d+) chưa đọc$/);
  if (unread) return `Notifications, ${unread[1]} unread`;
  const day = text.match(/^(Hôm nay|Hôm qua),\s*(.+)$/);
  if (day) return `${day[1] === 'Hôm nay' ? 'Today' : 'Yesterday'}, ${translate(day[2], 'en')}`;
  const month = text.match(/^Tháng (\d{1,2}), (\d{4})$/);
  if (month && months[Number(month[1]) - 1]) return `${months[Number(month[1]) - 1]} ${month[2]}`;
  const date = text.match(/^Ngày (\d.*)$/);
  if (date) return `Date ${date[1]}`;
  const licenseClass = text.match(/^Hạng (.+)$/);
  if (licenseClass) return `Class ${licenseClass[1]}`;
  const deposit = text.match(/^(.+ đ) đã được cộng vào ví của bạn\.$/);
  if (deposit) return `${deposit[1]} was added to your wallet.`;
  const withdrawal = text.match(/^YMo đã tiếp nhận yêu cầu rút (.+ đ)\.$/);
  if (withdrawal) return `YMo has received your withdrawal request for ${withdrawal[1]}.`;
  const earnings = text.match(/^Thu nhập chuyến (.+): (.+)$/);
  if (earnings) return `Trip ${earnings[1]} earnings: ${earnings[2]}`;
  const image = text.match(/^Xem (.+) (mặt trước|mặt sau)$/);
  if (image) return `View ${translate(image[1], 'en')} ${image[2] === 'mặt trước' ? 'front' : 'back'}`;
  const reading = text.match(/^(.+), (chưa đọc|đã đọc)\. (.+)$/);
  if (reading) return `${translate(reading[1], 'en')}, ${reading[2] === 'chưa đọc' ? 'unread' : 'read'}. ${translate(reading[3], 'en')}`;
  if (text.includes('\n')) return text.split('\n').map(part => translate(part, 'en')).join('\n');
  if (text.includes(' · ')) return text.split(' · ').map(part => translate(part, 'en')).join(' · ');
  if (text.includes(', ')) return text.split(', ').map(part => translate(part, 'en')).join(', ');
  const label = text.match(/^(.+?):(?: (.+))?$/);
  if (label && Object.hasOwn(english, label[1])) return `${english[label[1]]}:${label[2] ? ` ${translate(label[2], 'en')}` : ''}`;
  return text;
}

export function translate(text: string, language: Language): string {
  if (language === 'vi' || !text) return text;
  const trimmed = text.trim();
  const translated = englishText(trimmed)
    .replace(/([+−-]?\d[\d.]*)(?:\s+)đ(?=$|[\s.,;:!?])/g, (_, amount: string) => `${amount.replace(/\./g, ',')} ₫`)
    .replace(/(\d+),(\d+) km\b/g, '$1.$2 km')
    .replace(/(\d+),(\d+)(?=\s*\/\s*5)/g, '$1.$2');
  return text.slice(0, text.indexOf(trimmed)) + translated + text.slice(text.indexOf(trimmed) + trimmed.length);
}
