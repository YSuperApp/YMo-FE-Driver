import { Image } from 'expo-image';

import { driverColors } from '@/constants/driver-theme';

const sources = {
  home: require('@/assets/images/driver-icons/home.svg'),
  car: require('@/assets/images/driver-icons/car-side.svg'),
  wallet: require('@/assets/images/driver-icons/wallet.svg'),
  user: require('@/assets/images/driver-icons/user.svg'),
  bell: require('@/assets/images/driver-icons/bell.svg'),
  power: require('@/assets/images/driver-icons/power.svg'),
  clock: require('@/assets/images/driver-icons/clock.svg'),
  locate: require('@/assets/images/driver-icons/locate.svg'),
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
