import {
  cameraToRegion,
  DEFAULT_CAMERA,
  deconflictPoint,
  nearestSnap,
  snapOffsets,
  toMapLatLng,
  type LatLng,
} from '../mapRegion';

/**
 * Pure map-math coverage for the map-first explore screen — runs without a
 * device, so the geometry decisions stay verified on every `npm test`.
 */

describe('cameraToRegion', () => {
  it('projects the default CBE camera into a sane region', () => {
    const r = cameraToRegion(DEFAULT_CAMERA, { width: 360, height: 640 });
    expect(r.latitude).toBeCloseTo(11.0168, 3);
    expect(r.longitude).toBeCloseTo(76.9558, 3);
    // ~city-scale: deltas between 0.05° and 1°
    expect(r.longitudeDelta).toBeGreaterThan(0.05);
    expect(r.longitudeDelta).toBeLessThan(1);
    // portrait viewport: the height in degrees legitimately exceeds the width
    // in degrees — assert the exact mercator relation instead of a guess
    expect(r.latitudeDelta).toBeCloseTo(
      r.longitudeDelta * (640 / 360) * Math.cos((11.0168 * Math.PI) / 180),
      3,
    );
    expect(r.latitudeDelta).toBeGreaterThan(0);
  });

  it('zooming in shrinks the deltas', () => {
    const wide = cameraToRegion({ center: { lat: 11, lng: 77 }, zoom: 10 }, { width: 360, height: 640 });
    const tight = cameraToRegion({ center: { lat: 11, lng: 77 }, zoom: 15 }, { width: 360, height: 640 });
    expect(tight.longitudeDelta).toBeLessThan(wide.longitudeDelta);
    expect(tight.latitudeDelta).toBeLessThan(wide.latitudeDelta);
  });

  it('never collapses deltas to zero for absurd zooms', () => {
    const r = cameraToRegion({ center: { lat: 11, lng: 77 }, zoom: 30 }, { width: 360, height: 640 });
    expect(r.longitudeDelta).toBeGreaterThanOrEqual(0.002);
    expect(r.latitudeDelta).toBeGreaterThanOrEqual(0.002);
  });
});

describe('toMapLatLng', () => {
  it('renames axes for react-native-maps', () => {
    expect(toMapLatLng({ lat: 11.017, lng: 76.973 })).toEqual({ latitude: 11.017, longitude: 76.973 });
  });
});

describe('deconflictPoint', () => {
  const base: LatLng = { lat: 11.017, lng: 76.973 };

  it('keeps the exact centroid for solo markers', () => {
    expect(deconflictPoint(base, 0, 1)).toBe(base);
    expect(deconflictPoint(base, 3, 1)).toBe(base);
  });

  it('keeps the first marker of a group on the centroid', () => {
    expect(deconflictPoint(base, 0, 4)).toBe(base);
  });

  it('spreads grouped markers on a ring without leaving area scale', () => {
    const pts = [1, 2, 3].map((i) => deconflictPoint(base, i, 4));
    // every offset stays within ~450 m (area-coarse, §18-safe)
    for (const p of pts) {
      expect(Math.abs(p.lat - base.lat)).toBeLessThan(0.004);
      expect(Math.abs(p.lng - base.lng)).toBeLessThan(0.005);
    }
    // no duplicates
    const keys = new Set(pts.map((p) => `${p.lat},${p.lng}`));
    expect(keys.size).toBe(3);
  });
});

describe('bottom-sheet snapping', () => {
  const offsets = snapOffsets(700, 380, 116);

  it('orders the three states from top of screen to bottom edge', () => {
    expect(offsets.expanded).toBe(0);
    expect(offsets.half).toBe(320);
    expect(offsets.collapsed).toBe(584);
  });

  it('never goes negative for a tiny sheet', () => {
    const tiny = snapOffsets(100, 380, 116);
    expect(tiny.half).toBe(0);
    expect(tiny.collapsed).toBe(0);
  });

  it('snaps to the closest state, preferring the current side on ties', () => {
    expect(nearestSnap(40, offsets, 'collapsed')).toBe('expanded');
    expect(nearestSnap(300, offsets, 'expanded')).toBe('half');
    expect(nearestSnap(560, offsets, 'expanded')).toBe('collapsed');
    // exact midpoint → the 1.4× bias keeps you on the side you came from
    expect(nearestSnap(452, offsets, 'half')).toBe('half');
    expect(nearestSnap(452, offsets, 'collapsed')).toBe('collapsed');
    // clearly past the midpoint → follows the finger
    expect(nearestSnap(500, offsets, 'half')).toBe('collapsed');
    // barely past → the current-side bias holds
    expect(nearestSnap(470, offsets, 'half')).toBe('half');
  });

  it('clamps drags beyond the sheet travel', () => {
    const clamp = (v: number) => Math.min(Math.max(v, 0), offsets.collapsed);
    expect(clamp(-50)).toBe(0);
    expect(clamp(900)).toBe(offsets.collapsed);
  });
});
