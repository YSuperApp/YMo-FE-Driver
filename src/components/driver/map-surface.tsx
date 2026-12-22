import type { MapSurfaceProps } from '@/types/driver-map';

import { MapPlaceholder } from './map-placeholder';

export function MapSurface(_props: MapSurfaceProps) {
  return <MapPlaceholder message="Mở ứng dụng trên điện thoại để sử dụng bản đồ."/>;
}
