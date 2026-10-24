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
    pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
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
 * Best catalog-Area match for a detected point. Areas have no lat/lng in the
 * public catalog, so we match by NAME against the geocoded components
 * (suburb/city/district), scoring how much of the area's city+name appears.
 * Returns the best area or null (caller shows the address and blocks submit
 * until an area is resolved / typed).
 */
export function matchArea(
  areas: { publicId: string; city: string; name: string }[],
  geo: GeocodeAddress,
): { publicId: string; city: string; name: string } | null {
  const hay = [
    geo.display,
    geo.suburb,
    geo.city,
    geo.district,
    geo.region,
    geo.road,
  ]
    .filter((s): s is string => s != null && s.length > 0)
    .map((s) => s.toLowerCase());

  if (hay.length === 0) return null;

  const norm = (s: string) => s.toLowerCase().trim();

  let best: { publicId: string; city: string; name: string } | null = null;
  let bestScore = 0;
  for (const area of areas) {
    let score = 0;
    if (hay.some((h) => h.includes(norm(area.name)))) score += 2; // name hit
    if (hay.some((h) => h.includes(norm(area.city)))) score += 1; // city hit
    if (score > bestScore) {
      bestScore = score;
      best = area;
    }
  }
  // a pure city match (score 1, no area name) is too weak — require the name
  return bestScore >= 2 ? best : null;
}