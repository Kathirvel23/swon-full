import { useEffect, useRef, useState } from 'react';
import { activeMessages } from '@/i18n';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import type { GeoPoint } from '@/lib/geolocation';
import {
  loadGoogleMaps,
  type GoogleMapsNamespace,
} from './OpportunityMapView.web';

/**
 * Web picking map for the business-profile location field — same contract as
 * the native LocationMap. Uses the Google JS API (already loaded by the
 * explore screen) with a single draggable marker; moves report via onChange.
 * Falls back to a plain pointer-colour panel if the map cannot load.
 */

interface Props {
  point: GeoPoint;
  recenterKey: number;
  onChange: (point: GeoPoint) => void;
}

/** Minimal surface of the Google objects this file drives. */
interface LocalMap {
  setCenter(c: { lat: number; lng: number }): void;
  addListener(event: string, handler: (e?: unknown) => void): unknown;
}
interface LocalMarker {
  setPosition(p: { lat: number; lng: number }): void;
  addListener(event: string, handler: (e?: unknown) => void): unknown;
}

/** Extract a lat/lng pair from a Google event (click or dragend). */
function toPoint(e?: unknown): GeoPoint | null {
  const latLng = (e as { latLng?: { lat(): number; lng(): number } | null } | undefined)?.latLng;
  if (!latLng) return null;
  const lat = latLng.lat();
  const lng = latLng.lng();
  if (lat == null || lng == null) return null;
  return { latitude: lat, longitude: lng };
}

export function LocationMap({ point, recenterKey, onChange }: Props) {
  const hostRef = useRef<View | null>(null);
  const mapRef = useRef<LocalMap | null>(null);
  const markerRef = useRef<LocalMarker | null>(null);
  const googleRef = useRef<GoogleMapsNamespace | null>(null);
  const [failed, setFailed] = useState(false);
  const hold = useRef({ point, onChange });

  // keep latest props available to the lazily-attached listeners
  useEffect(() => {
    hold.current = { point, onChange };
  });

  useEffect(() => {
    let cancelled = false;

    loadGoogleMaps()
      .then((maps) => {
        if (cancelled) return;
        const host = hostRef.current as unknown as HTMLElement | null;
        if (!host) return;
        googleRef.current = maps;

        const map = new maps.Map(host, {
          center: { lat: point.latitude, lng: point.longitude },
          zoom: 16,
          disableDefaultUI: true,
          clickableIcons: false,
          backgroundColor: Colors.light.background,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: false,
          rotateControl: false,
          scaleControl: false,
        } as Record<string, unknown>) as unknown as LocalMap;
        mapRef.current = map;

        const markerCtor = (
          maps as unknown as {
            Marker: new (options: Record<string, unknown>) => LocalMarker;
          }
        ).Marker;
        const marker = new markerCtor({
          position: { lat: point.latitude, lng: point.longitude },
          map: mapRef.current,
          draggable: true,
        });
        markerRef.current = marker;

        map.addListener('click', (e?: unknown) => {
          const pt = toPoint(e);
          if (pt) hold.current.onChange(pt);
        });
        marker.addListener('dragend', (e?: unknown) => {
          const pt = toPoint(e);
          if (pt) hold.current.onChange(pt);
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      mapRef.current = null;
      markerRef.current = null;
      googleRef.current = null;
    };
    // marker + single load once; recentring handled by prop effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // recentre + reposition the marker on a fresh detection
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    (map as { setCenter(c: { lat: number; lng: number }): void }).setCenter({
      lat: point.latitude,
      lng: point.longitude,
    });
    marker.setPosition({ lat: point.latitude, lng: point.longitude });
  }, [recenterKey, point]);

  return (
    <View style={styles.fill} accessibilityLabel="Location map">
      <View ref={hostRef} style={styles.fill} />
      {failed ? (
        <View style={styles.fallback} pointerEvents="none">
          <Text style={styles.fallbackText}>{activeMessages.common.mapUnavailable}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: Colors.light.background,
  },
  fallback: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.three,
  },
  fallbackText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    padding: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.card,
  },
});