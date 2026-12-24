type TripReference = {id: string; status: number} | null;

export function activeTripId(trip: TripReference): string | null {
  return trip && trip.id && [1, 2, 3].includes(trip.status) ? trip.id : null;
}

export function tripNavigationDecision(previousTripId: string | null, trip: TripReference, pathname: string) {
  const tripId = activeTripId(trip);
  return {tripId, open: tripId !== null && tripId !== previousTripId && pathname !== '/active-trip'};
}
