export const driverColors = {
  primary: '#0878FF',
  primarySoft: '#E6F4FF',
  cyan: '#00ACF8',
  ink: '#252936',
  secondary: '#757D8B',
  border: '#EFF1F5',
  surface: '#FFFFFF',
  background: '#F7F9FC',
  offline: '#EEF0F4',
  success: '#07833E',
  cancelled: '#D14D00',
  destination: '#FF6B00',
  section: '#EAF3FF',
} as const;

export const driverDemandColors = [
  {stroke: 'transparent', fill: 'transparent'},
  {stroke: '#0878FF66', fill: '#0878FF24'},
  {stroke: '#0878FFAA', fill: '#0878FF55'},
  {stroke: '#0050DC', fill: '#0050DC99'},
] as const;

export const driverAuthColors = {
  primary: '#0050DC',
  ink: '#11264F',
  muted: '#53617C',
  placeholder: '#8B8D95',
  border: '#CDD3DE',
  error: '#B42318',
  surface: '#FFFFFF',
  focus: '#F6FAFF',
} as const;

// Preview data only. Replace with the authenticated driver's daily summary.
export const driverPreview = {
  name: 'Nguyễn Minh Anh',
  earnings: '245.000 đ',
  completedTrips: 8,
  onlineTime: '4 giờ 20 phút',
};
