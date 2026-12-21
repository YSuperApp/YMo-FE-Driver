export type TripStatus = 'completed' | 'cancelled';
export type TripFilter = 'all' | TripStatus;
export type TripPaymentMethod = 'card' | 'wallet' | 'cash';

export type DriverTrip = {
  id: string;
  date: string;
  time: string;
  service: string;
  pickup: string;
  destination: string;
  distanceKm: number;
  earnings: number;
  status: TripStatus;
  paymentMethod: TripPaymentMethod;
  cancellationReason?: string;
};

export type TripSection = {
  date: string;
  data: DriverTrip[];
};
