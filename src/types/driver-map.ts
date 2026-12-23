import type { DispatchHexagon, DispatchTrip, DriverFix } from './dispatch';

export type MapSurfaceProps = { fix: DriverFix | null; hexagons: DispatchHexagon[]; trip: DispatchTrip | null; recenter: number; vehicleType?: number | null };
