import { AREA_MATCH_RADIUS_KM, distanceKm, matchArea } from '../geolocation';

/**
 * "Use my current location" must land in the area field. The old matcher
 * required the area NAME to appear in the address, so any fix outside the two
 * seeded cities left the field empty. These cases pin the new order of
 * evidence: nearest seeded centroid → city name → area name.
 */

const CBE = { publicId: 'area_cbe_gandhipuram', city: 'Coimbatore', name: 'Gandhipuram', lat: 11.017, lng: 76.973 };
const MDU = { publicId: 'area_mdu_anna_nagar', city: 'Madurai', name: 'Anna Nagar', lat: 9.925, lng: 78.146 };
const CHENNAI = { publicId: 'area_che_t_nagar', city: 'Chennai', name: 'T. Nagar', lat: 13.0418, lng: 80.2341 };

describe('distanceKm', () => {
  it('is ~0 for the same point', () => {
    expect(distanceKm({ latitude: 11, longitude: 77 }, { latitude: 11, longitude: 77 })).toBeCloseTo(0, 6);
  });

  it('measures Coimbatore → Madurai at a believable distance', () => {
    const km = distanceKm({ latitude: 11.0168, longitude: 76.9558 }, { latitude: 9.9252, longitude: 78.1198 });
    expect(km).toBeGreaterThan(160); // straight-line is ~176 km
    expect(km).toBeLessThan(200);
  });
});

describe('matchArea', () => {
  it('snaps a fix to the nearest seeded area even when the geocoder names another locality', () => {
    // Standing in Gandhipuram; the platform geocoder says "Coimbatore".
    const geo = { city: 'Coimbatore', suburb: 'Coimbatore', display: 'Coimbatore, Tamil Nadu' };
    const area = matchArea([CBE, MDU, CHENNAI], geo, { latitude: 11.018, longitude: 76.974 });
    expect(area?.publicId).toBe(CBE.publicId);
  });

  it('resolves a city that was never seeded before this change', () => {
    const area = matchArea([CBE, MDU], { city: 'Madurai', display: 'Madurai, Tamil Nadu' }, {
      latitude: 9.93,
      longitude: 78.14,
    });
    expect(area?.publicId).toBe(MDU.publicId);
  });

  it('does not snap a fix that is farther than the radius from every area', () => {
    const far = { latitude: 8.18, longitude: 77.41 }; // Nagercoil, nothing seeded nearby
    expect(matchArea([CBE, MDU, CHENNAI], { city: 'Nagercoil' }, far)).toBeNull();
    expect(AREA_MATCH_RADIUS_KM).toBeGreaterThan(0);
  });

  it('falls back to a city match when areas carry no coordinates', () => {
    const plain = [
      { publicId: 'a1', city: 'Chennai', name: 'Adyar' },
      { publicId: 'a2', city: 'Salem', name: 'Fairlands' },
    ];
    const area = matchArea(plain, { city: 'Salem', display: 'Salem, Tamil Nadu' }, {
      latitude: 13.0,
      longitude: 80.25,
    });
    expect(area?.publicId).toBe('a2');
  });

  it('prefers the area whose name appears in the address', () => {
    const plain = [
      { publicId: 'a1', city: 'Chennai', name: 'Adyar' },
      { publicId: 'a2', city: 'Chennai', name: 'Velachery' },
    ];
    const area = matchArea(plain, { road: 'Velachery Main Road', city: 'Chennai' });
    expect(area?.publicId).toBe('a2');
  });

  it('never suggests an area outside the radius, even when the geocoder names that city', () => {
    // Standing between Pollachi and Coimbatore; the geocoder says "Coimbatore".
    // The old matcher returned the first Coimbatore locality — 40 km away.
    const geo = { city: 'Coimbatore', district: 'Coimbatore', display: 'Coimbatore, Tamil Nadu' };
    const area = matchArea([CBE, MDU, CHENNAI], geo, { latitude: 10.66, longitude: 76.99 }); // ~40 km south
    expect(area).toBeNull();
  });

  it('returns null when nothing at all is known', () => {
    expect(matchArea([CBE], {})).toBeNull();
    expect(matchArea([], { city: 'Coimbatore' })).toBeNull();
  });
});
