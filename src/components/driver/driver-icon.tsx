import { Image } from '@/components/localized';
import { driverColors } from '@/constants/driver-theme';

const sources = {
  bolt: require('@/assets/images/driver-icons/bolt.svg'),
  home: require('@/assets/images/driver-icons/home.svg'),
  car: require('@/assets/images/driver-icons/car-side.svg'),
  wallet: require('@/assets/images/driver-icons/wallet.svg'),
  user: require('@/assets/images/driver-icons/user.svg'),
  bell: require('@/assets/images/driver-icons/bell.svg'),
  power: require('@/assets/images/driver-icons/power.svg'),
  clock: require('@/assets/images/driver-icons/clock.svg'),
  locate: require('@/assets/images/driver-icons/locate.svg'),
  navigation: require('@/assets/images/driver-icons/navigation.svg'),
  arrow: require('@/assets/images/driver-icons/arrow.svg'),
  close: require('@/assets/images/driver-icons/close.svg'),
  shield: require('@/assets/images/driver-icons/shield.svg'),
  pin: require('@/assets/images/driver-icons/pin.svg'),
  calendar: require('@/assets/images/driver-icons/calendar.svg'),
  creditCard: require('@/assets/images/driver-icons/credit-card.svg'),
  sort: require('@/assets/images/driver-icons/sort.svg'),
  lock: require('@/assets/images/driver-icons/lock.svg'),
  eye: require('@/assets/images/driver-icons/eye.svg'),
  eyeOff: require('@/assets/images/driver-icons/eye-off.svg'),
  headset: require('@/assets/images/driver-icons/headset.svg'),
  plusCircle: require('@/assets/images/driver-icons/plus-circle.svg'),
  withdraw: require('@/assets/images/driver-icons/withdraw.svg'),
  layers: require('@/assets/images/driver-icons/layers.svg'),
  bike: require('@/assets/images/driver-icons/bike.svg'),
  settings: require('@/assets/images/driver-icons/settings.svg'),
  idCard: require('@/assets/images/driver-icons/id-card.svg'),
  bank: require('@/assets/images/driver-icons/bank.svg'),
  sliders: require('@/assets/images/driver-icons/sliders.svg'),
  document: require('@/assets/images/driver-icons/document.svg'),
  logOut: require('@/assets/images/driver-icons/log-out.svg'),
  star: require('@/assets/images/driver-icons/star.svg'),
  refresh: require('@/assets/images/driver-icons/refresh.svg'),
  palette: require('@/assets/images/driver-icons/palette.svg'),
  checkDouble: require('@/assets/images/driver-icons/check-double.svg'),
  language: require('@/assets/images/driver-icons/language.svg'),
  search: require('@/assets/images/driver-icons/search.svg'),
  chat: require('@/assets/images/driver-icons/chat.svg'),
  call: require('@/assets/images/driver-icons/call.svg'),
  phone: require('@/assets/images/driver-icons/phone.svg'),
  ticket: require('@/assets/images/driver-icons/ticket.svg'),
  coins: require('@/assets/images/driver-icons/coins.svg'),
  history: require('@/assets/images/driver-icons/history.svg'),
} as const;

export type DriverIconName = keyof typeof sources;

export function DriverIcon({ name, size = 24, color = driverColors.ink, filled = false }: {
  name: DriverIconName;
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  const source = name === 'home' && filled
    ? require('@/assets/images/driver-icons/home-filled.svg')
    : sources[name];

  return <Image source={source} tintColor={color} contentFit="contain" style={{ width: size, height: size }} accessible={false} />;
}
