/**
 * Pure map math for the map-first discovery screen — kept dependency-free so
 * it is unit-testable without a device (see ./__tests__/mapRegion.test.ts).
 * All functions are deterministic; nothing here touches React or native APIs.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface MapCamera {
  center: LatLng;
  zoom: number;
}

/** city-scale start camera when nothing is known yet (Coimbatore, §6 launch). */
export const DEFAULT_CAMERA: MapCamera = {
  center: { lat: 11.0168, lng: 76.9558 },
  zoom: 11.5,
};

/** mapRegion LatLng {lat,lng} → react-native-maps LatLng {latitude,longitude} */
export const toMapLatLng = (p: LatLng): { latitude: number; longitude: number } => ({
  latitude: p.lat,
  longitude: p.lng,
});

export interface Region {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

/**
 * Convert a zoom-level camera into the lat/lng-delta region shape the native
 * map expects, using the real stage viewport (mercator cos-latitude fix).
 */
export function cameraToRegion(
  camera: MapCamera,
  viewport: { width: number; height: number },
): Region {
  const lngDelta = Math.max((viewport.width * 360) / (256 * 2 ** camera.zoom), 0.002);
  const latDelta = Math.max(
    (lngDelta * (viewport.height / viewport.width)) * Math.cos((camera.center.lat * Math.PI) / 180),
    0.002,
  );
  return {
    latitude: camera.center.lat,
    longitude: camera.center.lng,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
  };
}

/**
 * De-conflict markers that share a service area: deterministic ring offset
 * (~290 m radius) so N jobs in the same area are individually tappable while
 * every marker stays inside its own area's coarse footprint (§18-safe).
 */
export function deconflictPoint(base: LatLng, indexInArea: number, areaTotal: number): LatLng {
  if (areaTotal <= 1 || indexInArea <= 0) return base;
  const angle = (2 * Math.PI * Math.min(indexInArea, areaTotal - 1)) / areaTotal - Math.PI / 2;
  const radius = 0.0026;
  const lngScale = 1 / Math.cos((base.lat * Math.PI) / 180);
  return {
    lat: Number((base.lat + Math.sin(angle) * radius).toFixed(6)),
    lng: Number((base.lng + Math.cos(angle) * radius * lngScale).toFixed(6)),
  };
}

export type SheetSnap = 'expanded' | 'half' | 'collapsed';

/** translateY targets for the three bottom-sheet states (0 = fully expanded). */
export function snapOffsets(
  sheetHeight: number,
  halfHeight: number,
  collapsedHeight: number,
): Record<SheetSnap, number> {
  return {
    expanded: 0,
    half: Math.max(sheetHeight - halfHeight, 0),
    collapsed: Math.max(sheetHeight - collapsedHeight, 0),
  };
}

/** which snap a released drag is closest to (weighted 1.4× toward the current side). */
export function nearestSnap(
  offset: number,
  offsets: Record<SheetSnap, number>,
  current: SheetSnap,
): SheetSnap {
  const order: SheetSnap[] = ['expanded', 'half', 'collapsed'];
  let best: SheetSnap = current;
  let bestDist = Infinity;
  for (const key of order) {
    const dist = Math.abs(offset - offsets[key]) * (key === current ? 1 / 1.4 : 1);
    if (dist < bestDist) {
      bestDist = dist;
      best = key;
    }
  }
  return best;
}
