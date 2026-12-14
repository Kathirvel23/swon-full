import { Ionicons } from '@expo/vector-icons';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { activeMessages } from '@/i18n';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Elevation, Fonts, Spacing } from '@/constants/theme';
import type { JobStatus } from '@/api/jobs';
import type { MapCamera } from '@/lib/mapRegion';

/**
 * Web implementation of the explore map layer — the SAME component contract as
 * the native react-native-maps one (Metro resolves OpportunityMapView.web.tsx
 * for platform=web and OpportunityMapView.tsx for iOS/Android), so the screen
 * renders the identical map-first experience on every platform with no
 * Platform branch in the screen itself.
 *
 * Why the JS API here: react-native-maps has no web support. This module is the
 * only file in the app that talks to Google's JavaScript API, which keeps the
 * native build free of it (and keeps react-native-maps out of the web bundle
 * entirely — it used to crash static rendering).
 *
 * Pins are OUR DOM overlay, not google.maps.Marker: the marker overlay in the
 * current JS API build inserts no DOM for custom `content` (verified: neither a
 * legacy Marker nor a content node ever reaches the document), and an overlay
 * also matches the prototype exactly — absolutely-positioned bubbles over the
 * map stage (`.pin` in Current-App-UI-Prototype.html). Positions are projected
 * from the map's own bounds each frame, so they track pan/zoom precisely.
 *
 * The key comes from EXPO_PUBLIC_GOOGLE_MAPS_KEY (see .env.local). A missing,
 * unbilled or referrer-restricted key must never break the screen: the map
 * degrades to a branded placeholder and the bottom sheet keeps working.
 */

// ------------------------------------------------------------- Google types
// Minimal structural types for what this file uses — avoids pulling a global
// @types/google.maps dependency into the project.

interface GoogleLatLng {
  lat(): number;
  lng(): number;
}

interface GoogleLatLngBounds {
  extend(point: GoogleLatLng): GoogleLatLngBounds;
  getNorthEast(): GoogleLatLng;
  getSouthWest(): GoogleLatLng;
}

interface GoogleMap {
  setCenter(center: { lat: number; lng: number }): void;
  setZoom(zoom: number): void;
  fitBounds(bounds: GoogleLatLngBounds, padding?: Record<string, number>): void;
  getBounds(): GoogleLatLngBounds | null;
  addListener(event: string, handler: () => void): unknown;
}

interface MapsNamespace {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => GoogleMap;
  LatLngBounds: new () => GoogleLatLngBounds;
  LatLng: new (lat: number, lng: number) => GoogleLatLng;
}

export type { MapsNamespace as GoogleMapsNamespace };

interface GoogleNamespace {
  maps: MapsNamespace;
}

declare global {
  interface Window {
    google?: GoogleNamespace;
  }
}

// ------------------------------------------------------------- script loader
const SCRIPT_ID = 'swon-google-maps-js';
const CALLBACK_NAME = '__swonGoogleMapsReady';

let mapsPromise: Promise<MapsNamespace> | null = null;

/** Load the Maps JavaScript API exactly once per page, for every consumer. */
export function loadGoogleMaps(): Promise<MapsNamespace> {
  if (mapsPromise) return mapsPromise;

  mapsPromise = new Promise<MapsNamespace>((resolve, reject) => {
    const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY;
    if (!key) {
      reject(new Error('EXPO_PUBLIC_GOOGLE_MAPS_KEY is not set'));
      return;
    }
    if (window.google?.maps) {
      resolve(window.google.maps);
      return;
    }

    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      // a previous load is still in flight — poll for the global to appear
      const poll = window.setInterval(() => {
        if (window.google?.maps) {
          window.clearInterval(poll);
          resolve(window.google.maps);
        }
      }, 100);
      window.setTimeout(() => {
        window.clearInterval(poll);
        reject(new Error('Google Maps timed out'));
      }, 15000);
      return;
    }

    const globals = window as unknown as Record<string, unknown>;
    globals[CALLBACK_NAME] = () => {
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new Error('Google Maps loaded without an API namespace'));
    };

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    // `loading="async"` is Google's recommended loader (callback still fires)
    script.setAttribute('loading', 'async');
    script.async = true;
    script.defer = true;
    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}` +
      `&v=weekly&callback=${CALLBACK_NAME}`;
    script.onerror = () => reject(new Error('Google Maps failed to load'));
    document.head.appendChild(script);
  });

  return mapsPromise;
}

// ------------------------------------------------------------- pin projection
/** Web-Mercator normalised Y for a latitude (radians form, world ∈ ℝ). */
function mercY(latDeg: number): number {
  const clamped = Math.max(Math.min(latDeg, 85.05112878), -85.05112878);
  const rad = (clamped * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
}

/** Inverse of {@link mercY} for a pixel Y inside a world of `worldSize` px. */
function invMercY(pixelY: number, worldSize: number): number {
  const m = (0.5 - pixelY / worldSize) * 2 * Math.PI;
  return ((2 * Math.atan(Math.exp(m)) - Math.PI / 2) * 180) / Math.PI;
}

function samePositions(
  a: Record<string, { x: number; y: number }>,
  b: Record<string, { x: number; y: number }>,
): boolean {
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  for (const key of aKeys) {
    const next = b[key];
    if (!next) return false;
    if (Math.abs(a[key].x - next.x) > 0.75 || Math.abs(a[key].y - next.y) > 0.75) return false;
  }
  return true;
}

// ------------------------------------------------------------------ component
export interface MapMarkerSpec {
  id: string;
  coordinate: { latitude: number; longitude: number };
  status: JobStatus;
  /** headcount still open (0 = fully staffed) — drawn inside the pin */
  seatsLeft: number;
  /** spoken label — the pin text is intentionally minimal */
  label: string;
  /** prototype `.pin` bubble carries the pay (optional, native ignores it) */
  payLabel?: string;
  /** jobs grouped at this point — renders a count bubble instead of a pin */
  clusterCount?: number;
}

export interface OpportunityMapViewHandle {
  /** smooth camera move to a computed camera (see fitCamera) */
  animateTo: (camera: MapCamera) => void;
  /** frame specific points with pixel edge padding (keeps the sheet clear) */
  fitTo: (
    points: { latitude: number; longitude: number }[],
    padding: { top: number; right: number; bottom: number; left: number },
  ) => void;
}

interface Props {
  markers: MapMarkerSpec[];
  selectedId: string | null;
  initialCamera: MapCamera;
  /** stage viewport in px — kept for contract parity with the native map */
  viewport: { width: number; height: number };
  locationGranted: boolean;
  onMarkerPress: (id: string) => void;
  onMapPress: () => void;
  onUserLocationChange?: (coordinate: { latitude: number; longitude: number }) => void;
}

export const OpportunityMapView = forwardRef<OpportunityMapViewHandle, Props>(
  ({ markers, selectedId, initialCamera, onMarkerPress, onMapPress }, ref) => {
    const hostRef = useRef<View | null>(null);
    const mapRef = useRef<GoogleMap | null>(null);
    const googleRef = useRef<MapsNamespace | null>(null);
    const frameRef = useRef<number | null>(null);
    const [failed, setFailed] = useState(false);
    // The API loads asynchronously — pin positions must be (re)computed once
    // the map instance exists, otherwise projection runs against null.
    const [mapReady, setMapReady] = useState(false);
    const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});

    /** Project every marker into host-container pixels using the live bounds. */
    const project = useCallback(() => {
      const map = mapRef.current;
      const host = hostRef.current as unknown as HTMLElement | null;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const bounds = map ? map.getBounds() : null;
      let west: number;
      let east: number;
      let northLat: number;
      let southLat: number;
      if (bounds) {
        const ne = bounds.getNorthEast();
        const sw = bounds.getSouthWest();
        west = sw.lng();
        east = ne.lng();
        if (east <= west) east += 360; // antimeridian wrap (never hit in CBE)
        northLat = ne.lat();
        southLat = sw.lat();
      } else {
        // Degraded map (key without billing, quota, network): Google publishes no
        // bounds, yet the pin layer must still plot the REAL marker coordinates,
        // so frame the configured camera instead. Only the window is estimated —
        // no coordinate is invented.
        const worldSize = 256 * Math.pow(2, initialCamera.zoom);
        const cx = ((initialCamera.center.lng + 180) / 360) * worldSize;
        const cy = (0.5 - mercY(initialCamera.center.lat) / (2 * Math.PI)) * worldSize;
        west = ((cx - rect.width / 2) / worldSize) * 360 - 180;
        east = ((cx + rect.width / 2) / worldSize) * 360 - 180;
        northLat = invMercY(cy - rect.height / 2, worldSize);
        southLat = invMercY(cy + rect.height / 2, worldSize);
      }

      const spanX = east - west || 1e-9;
      const northY = mercY(northLat);
      const southY = mercY(southLat);
      const spanY = northY - southY || 1e-9;

      const next: Record<string, { x: number; y: number }> = {};
      for (const marker of markers) {
        let lng = marker.coordinate.longitude;
        if (lng < west) lng += 360;
        next[marker.id] = {
          x: Math.round((((lng - west) / spanX) * rect.width) * 10) / 10,
          y: Math.round((((northY - mercY(marker.coordinate.latitude)) / spanY) * rect.height) * 10) / 10,
        };
      }
      setPositions((prev) => (samePositions(prev, next) ? prev : next));
    }, [initialCamera.center.lat, initialCamera.center.lng, initialCamera.zoom, markers]);

    /** rAF-throttled projection so a drag repaints once per frame. */
    const scheduleProject = useCallback(() => {
      if (frameRef.current != null) return;
      frameRef.current = window.requestAnimationFrame(() => {
        frameRef.current = null;
        project();
      });
    }, [project]);

    // ---- boot the map once the host div exists and the API has loaded
    useEffect(() => {
      let cancelled = false;

      loadGoogleMaps()
        .then((maps) => {
          if (cancelled) return;
          const host = hostRef.current as unknown as HTMLElement | null;
          if (!host) return;

          googleRef.current = maps;
          const map = new maps.Map(host, {
            center: { lat: initialCamera.center.lat, lng: initialCamera.center.lng },
            zoom: initialCamera.zoom,
            // SWON owns the chrome (chips/FAB/sheet) — Google's UI is removed,
            // matching the native map (no compass, no zoom buttons).
            disableDefaultUI: true,
            clickableIcons: false,
            gestureHandling: 'greedy',
            backgroundColor: Colors.light.background,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            zoomControl: false,
            rotateControl: false,
            scaleControl: false,
          });
          mapRef.current = map;
          map.addListener('click', () => onMapPress());
          map.addListener('bounds_changed', () => scheduleProject());
          map.addListener('resize', () => scheduleProject());
          map.addListener('idle', () => project());
          setMapReady(true);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        });

      return () => {
        cancelled = true;
        if (frameRef.current != null) window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
        mapRef.current = null;
        googleRef.current = null;
      };
      // the map is created once; pin sync happens in the effects below
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ---- pins: re-project whenever the data or the ready state changes
    useEffect(() => {
      if (!mapReady) return;
      project();
    }, [mapReady, project]);

    // ---- pins: re-project on first idle too (bounds are only valid then)
    useEffect(() => {
      if (!mapReady) return;
      const id = window.setTimeout(() => project(), 350);
      return () => window.clearTimeout(id);
    }, [mapReady, project]);

    useImperativeHandle(
      ref,
      () => ({
        animateTo: (camera) => {
          const map = mapRef.current;
          if (!map) return;
          map.setCenter({ lat: camera.center.lat, lng: camera.center.lng });
          map.setZoom(camera.zoom);
        },
        fitTo: (points, padding) => {
          const maps = googleRef.current;
          const map = mapRef.current;
          if (!maps || !map || points.length === 0) return;
          // a single point has zero-size bounds — keep a readable street zoom
          if (points.length === 1) {
            const only = points[0];
            map.setCenter({ lat: only.latitude, lng: only.longitude });
            map.setZoom(14);
            return;
          }
          const bounds = new maps.LatLngBounds();
          for (const point of points) bounds.extend(new maps.LatLng(point.latitude, point.longitude));
          map.fitBounds(bounds, {
            top: padding.top,
            right: padding.right,
            bottom: padding.bottom,
            left: padding.left,
          });
        },
      }),
      [],
    );

    // A missing/rejected key must not blank the screen: show a branded panel
    // and let the sheet (search, chips, cards, detail) carry the experience.
    if (failed) {
      return (
        <View style={[styles.fill, styles.fallback]} accessibilityLabel={activeMessages.common.mapUnavailable}>
          <View style={styles.fallbackBadge}>
            <Text style={styles.fallbackTitle}>{activeMessages.common.mapUnavailable}</Text>
            <Text style={styles.fallbackText}>
              Google Maps could not load. Set EXPO_PUBLIC_GOOGLE_MAPS_KEY in Mobile App/.env.local
              and restart the dev server — the list below still works.
            </Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.fill} accessibilityLabel="Opportunities map">
        {/* the Google map owns its own gestures; the pin layer above it is
            box-none so panning/tapping empty map still reaches the map */}
        <View ref={hostRef} style={styles.fill} />
        <View style={styles.pinLayer} pointerEvents="box-none">
          {markers.map((marker) => {
            const pos = positions[marker.id];
            if (!pos) return null;
            const selected = marker.id === selectedId;
            const clustered = (marker.clusterCount ?? 0) > 1;

            if (clustered) {
              return (
                <Pressable
                  key={marker.id}
                  onPress={() => onMarkerPress(marker.id)}
                  accessibilityRole="button"
                  accessibilityLabel={marker.label}
                  accessibilityState={{ selected }}
                  style={[styles.pin, { left: pos.x, top: pos.y }, selected ? styles.pinSelected : null]}
                >
                  <View style={[styles.clusterBubble, selected && styles.clusterBubbleOn]}>
                    <Text style={styles.clusterText}>{marker.clusterCount}</Text>
                  </View>
                  <View style={styles.clusterTail} />
                </Pressable>
              );
            }

            // navy briefcase pin (selected = mint), matching the native map
            const tone = selected
              ? { bg: Colors.light.accent, fg: Colors.light.primaryDeep }
              : { bg: Colors.light.primary, fg: Colors.light.onPrimary };

            return (
              <Pressable
                key={marker.id}
                onPress={() => onMarkerPress(marker.id)}
                accessibilityRole="button"
                accessibilityLabel={marker.label}
                accessibilityState={{ selected }}
                style={[
                  styles.pin,
                  { left: pos.x, top: pos.y },
                  selected ? styles.pinSelected : null,
                ]}
              >
                <View
                  style={[
                    styles.jobPin,
                    { backgroundColor: tone.bg, borderColor: tone.fg },
                  ]}
                >
                  <Ionicons name="briefcase" size={15} color={tone.fg} />
                </View>
                <View style={[styles.pinTail, { borderTopColor: tone.bg }]} />
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  },
);

OpportunityMapView.displayName = 'OpportunityMapView';

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  pinLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  pin: {
    position: 'absolute',
    alignItems: 'center',
    // anchor the bubble's bottom-centre on the projected coordinate
    transform: [{ translateX: '-50%' }, { translateY: '-100%' }],
  },
  pinSelected: {
    zIndex: 10,
  },
  pinBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2.5,
    ...Elevation.lift,
  },
  jobPin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    ...Elevation.lift,
  },
  clusterBubble: {
    minWidth: 38,
    height: 38,
    paddingHorizontal: 6,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentSoft,
    borderWidth: 2.5,
    borderColor: Colors.light.primary,
    ...Elevation.lift,
  },
  clusterBubbleOn: {
    backgroundColor: Colors.light.accent,
  },
  clusterText: {
    fontFamily: Fonts.display,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.light.primaryDeep,
  },
  clusterTail: {
    width: 0,
    height: 0,
    marginTop: 2,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: Colors.light.accentSoft,
  },
  pinPay: {
    fontFamily: Fonts.display,
    fontSize: 13,
    fontWeight: '800',
  },
  pinSeats: {
    fontFamily: Fonts.bodySemi,
    fontSize: 11,
    opacity: 0.8,
  },
  pinTail: {
    width: 0,
    height: 0,
    marginTop: 2,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomWidth: 0,
    borderBottomColor: 'transparent',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    backgroundColor: Colors.light.background,
  },
  fallbackBadge: {
    gap: Spacing.one,
    maxWidth: 360,
    padding: Spacing.four,
    borderRadius: 18,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.line,
    ...Elevation.card,
  },
  fallbackTitle: {
    fontFamily: Fonts.display,
    fontSize: 15,
    color: Colors.light.text,
  },
  fallbackText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.light.textMuted,
  },
});
