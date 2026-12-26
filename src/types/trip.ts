export type TripStatus = 'completed' | 'cancelled';
export type TripFilter = 'all' | TripStatus;
export type TripPaymentMethod = 'card' | 'wallet' | 'cash' | 'online';

export type DriverTrip = {
  id: string;
  date: string;
  time: string;
  service: string;
  pickup: string;
  destination: string;
  distanceKm: number | null;
  fareAmount: string | null;
  status: TripStatus;
  paymentMethod: TripPaymentMethod | null;
  cancellationReason?: string;
};

export type TripSection = {
  date: string;
  data: DriverTrip[];
};
