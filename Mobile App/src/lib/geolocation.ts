import { Platform } from 'react-native';
import * as Location from 'expo-location';

/**
 * Geolocation helpers for the business-profile location field.
 *
 * Native uses expo-location (platform geocoder, no API key). On web,
 * expo-location reads navigator.geolocation for position but its
 * reverseGeocodeAsync is not implemented there, so web falls back to
 * OpenStreetMap's public Nominatim service (no key). Nominatim is a
 * reversible dev default — swap for a billed geocoder (Google Places /
 * Mapbox) before scale; see decision register.
 */

export type GeoPoint = { latitude: number; longitude: number };

export class GeoError extends Error {
  readonly kind: 'denied' | 'unavailable';
  constructor(kind: 'denied' | 'unavailable', message: string) {
    super(message);
    this.kind = kind;
  }
}

/** Hard ceiling so a stalled GPS fix can never wedge the UI (button stays disabled). */
const POSITION_TIMEOUT_MS = 15000;

/** Ask for foreground location permission and resolve the current position. */
export async function requestCurrentPosition(): Promise<GeoPoint> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) {
    throw new GeoError('denied', 'Location permission not granted');
  }
  let pos: Location.LocationObject;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const fix = (accuracy: Location.Accuracy) =>
      Location.getCurrentPositionAsync({ accuracy });
    // High first: a coarse network fix can be several km out, which made
    // "use my current location" land on an area 40 km away. Fall back to a
    // balanced fix if the device cannot get a GPS lock in time.
    pos = await Promise.race([
      fix(Location.Accuracy.High).catch(() => fix(Location.Accuracy.Balanced)),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new GeoError('unavailable', 'Location timed out')),
          POSITION_TIMEOUT_MS,
        );
      }),
    ]);
  } catch {
    throw new GeoError('unavailable', 'Position unavailable');
  } finally {
    // the losing branch of the race must not leave a pending timer behind
    if (timer) clearTimeout(timer);
  }
  return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
}

type GeocodeAddress = Record<string, string | undefined>;

/** Reverse-geocode a point into a small dict + free-text address. */
export async function reverseGeocode(point: GeoPoint): Promise<GeocodeAddress> {
  if (Platform.OS === 'web') {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16` +
      `&lat=${point.latitude}&lon=${point.longitude}&accept-language=en`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return {};
    const json = (await res.json()) as Record<string, unknown>;
    const a = (json.address ?? {}) as Record<string, string>;
    return {
      display: typeof json.display_name === 'string' ? json.display_name : undefined,
      suburb: a.suburb ?? a.neighbourhood ?? a.municipality,
      city: a.city ?? a.town ?? a.village,
      district: a.state_district ?? a.county,
      region: a.state,
      road: a.road,
    };
  }

  try {
    const list = await Location.reverseGeocodeAsync(point);
    const first = list[0];
    if (!first) return {};
    return {
      suburb: first.subregion ?? undefined,
      city: first.city ?? undefined,
      district: first.subregion ?? undefined,
      region: first.region ?? undefined,
      road: first.street ?? undefined,
      streetNumber: first.streetNumber ?? undefined,
    };
  } catch {
    return {};
  }
}

/** Build a human address string from geocode components (never blank). */
export function addressText(geo: GeocodeAddress): string {
  const parts = [geo.streetNumber, geo.road, geo.suburb, geo.city, geo.district, geo.region]
    .map((p) => (p == null ? '' : p.trim()))
    .filter(Boolean);
  return parts.join(', ');
}

/**
 * Forward geocode: typed address → point, so a hiring partner who is not
 * standing at the site can still drop an accurate pin. Same sources as
 * reverseGeocode (platform geocoder on device, Nominatim on web), and null
 * rather than throwing — the caller shows "not found, drag the pin instead".
 */
export async function geocodeAddress(text: string): Promise<GeoPoint | null> {
  const query = text.trim();
  if (query.length < 3) return null;

  if (Platform.OS === 'web') {
    const url =
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1` +
      `&accept-language=en&q=${encodeURIComponent(query)}`;
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) return null;
      const list = (await res.json()) as { lat?: string; lon?: string }[];
      const first = Array.isArray(list) ? list[0] : undefined;
      const latitude = Number(first?.lat);
      const longitude = Number(first?.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
      return { latitude, longitude };
    } catch {
      return null;
    }
  }

  try {
    const list = await Location.geocodeAsync(query);
    const first = list[0];
    if (!first) return null;
    return { latitude: first.latitude, longitude: first.longitude };
  } catch {
    return null;
  }
}

/** Catalog area as the picker sees it (lat/lng are the seeded centroids). */
export type AreaLike = {
  publicId: string;
  city: string;
  name: string;
  lat?: number | null;
  lng?: number | null;
};

/**
 * How far (km) a phone fix may sit from a seeded area centroid and still be
 * snapped to it. Wide enough for a rural fix on a city's outskirts (V1 area
 * coordinates are approximate centroids), narrow enough that Coimbatore never
 * wins a Chennai fix — the two are ~430 km apart.
 */
export const AREA_MATCH_RADIUS_KM = 18;

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance in km between two points. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Lowercase, punctuation-free form — "R.S. Puram" and "RS Puram" both → "r s puram". */
const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Best catalog-Area match for a detected point.
 *
 * Order of evidence, strongest first:
 *  1. DISTANCE — the nearest seeded area centroid within AREA_MATCH_RADIUS_KM.
 *     This is the case that used to fail: a GPS fix in Singanallur geocodes to
 *     "Singanallur" and matched, but a fix in e.g. Madurai matched nothing at
 *     all because only two cities were seeded.
 *  2. CITY — any area of the city the geocoder named, preferring one whose own
 *     name also appears in the address.
 *  3. NAME — the area's name appears in the address components.
 *
 * Returns null when nothing is close enough and no name/city matches; the
 * caller then shows the address and asks the user to pick an area by hand.
 */
export function matchArea(areas: AreaLike[], geo: GeocodeAddress, point?: GeoPoint): AreaLike | null {
  const components = [geo.suburb, geo.city, geo.district, geo.region, geo.road, geo.display]
    .filter((s): s is string => s != null && s.length > 0)
    .map(norm);

  /** How strongly the geocoded address names this area (0 = unrelated). */
  const nameScore = (area: AreaLike): number => {
    if (components.length === 0) return 0;
    const name = norm(area.name);
    const city = norm(area.city);
    let score = 0;
    if (name.length > 0 && components.some((c) => c.includes(name))) score += 2;
    if (city.length > 0 && components.some((c) => c.includes(city))) score += 1;
    return score;
  };

  // With real coordinates, distance is the only honest gate: a name/city hit on
  // an area 40 km away (wrong geocoder city, or "Coimbatore" → the first
  // Coimbatore locality at the far end of town) used to be returned as "your
  // area". Nothing outside AREA_MATCH_RADIUS_KM is ever suggested now.
  if (point) {
    const withCoords = areas.filter((a) => typeof a.lat === 'number' && typeof a.lng === 'number');
    // Nothing carries coordinates → distance cannot be judged; fall through to
    // the address-text rules below.
    if (withCoords.length > 0) {
      const candidates = withCoords
        .map((a) => ({
          area: a,
          km: distanceKm(point, { latitude: a.lat as number, longitude: a.lng as number }),
          score: nameScore(a),
        }))
        .filter((c) => c.km <= AREA_MATCH_RADIUS_KM);
      if (candidates.length === 0) return null;
      // Prefer an area the address actually names, then the closest one.
      candidates.sort((x, y) => y.score - x.score || x.km - y.km);
      return candidates[0].area;
    }
  }

  if (components.length === 0) return null;

  // 2) city match — the geocoder named a city we have areas in.
  const inCity = areas.filter((area) => {
    const city = norm(area.city);
    return city.length > 0 && components.some((c) => c.includes(city) || city.includes(c));
  });
  if (inCity.length > 0) {
    const named = inCity.find((area) => components.some((c) => c.includes(norm(area.name))));
    return named ?? inCity[0];
  }

  // 3) area-name match, scored so a city hit alone is never enough.
  let best: AreaLike | null = null;
  let bestScore = 0;
  for (const area of areas) {
    const score = nameScore(area);
    if (score > bestScore) {
      bestScore = score;
      best = area;
    }
  }
  return bestScore >= 2 ? best : null;
}