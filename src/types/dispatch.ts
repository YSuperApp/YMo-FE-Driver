export type DriverFix = { latitude: number; longitude: number; accuracy: number; observedAt: string };
export type DispatchTrip = {
  id: string; status: number; pickupLatitude: number; pickupLongitude: number;
  destinationLatitude: number; destinationLongitude: number; pickupLabel: string; destinationLabel: string;
  vehicleType: 1 | 2; payment: 0 | 1; createdAt: string; scheduledPickupAt: string | null;
  driverId: string | null; completedAt: string | null; fareAmount?: string | null;
  commissionAmount?: string | null; driverIncomeAmount?: string | null;
};
export type DispatchOffer = {
  id: string; expiresAt: string; pickupEtaSeconds: number; pickupDistanceMeters: number; trip: DispatchTrip;
  driverIncomeAmount?: number | null; distanceMeters?: number | null; durationSeconds?: number | null; passengerNote?: string | null;
};
export type DispatchState = { enabled: boolean; h3Resolution: number; offer: DispatchOffer | null; trip: DispatchTrip | null };
export type DispatchAction = 'accept' | 'decline' | 'arrive' | 'start' | 'complete' | 'cancel';
export type DispatchHexagon = { id: string; current: boolean; demand?: 0 | 1 | 2 | 3; coordinates: {latitude: number; longitude: number}[] };
