import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LocationMap } from '@/components/LocationMap';
import { Colors, Elevation, Fonts, Radius, Spacing, Touch, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import {
  addressText,
  GeoError,
  matchArea,
  requestCurrentPosition,
  reverseGeocode,
  type GeoPoint,
} from '@/lib/geolocation';

/**
 * Business-profile location field: replaces the area dropdown with a
 * location-based widget. Tap "Use my current location" → permission + GPS →
 * reverse-geocode → fill the address and auto-select the nearest catalog
 * Area. A live map (native Google / web Google JS) lets the user drag/tap the
 * pin to re-resolve. Each change reports to the parent via `onResolve`.
 */

export type AreaOption = { publicId: string; city: string; name: string };

export type LocationResult = {
  point: GeoPoint;
  address: string;
  city?: string;
  area?: AreaOption | null;
};

interface Props {
  areas: AreaOption[];
  onResolve: (result: LocationResult) => void;
  /** Compact: "use my location" button + matched-area chip only (no map). */
  compact?: boolean;
  /** Field label override (defaults to the generic "Location"). */
  label?: string;
}

const MAP_HEIGHT = 180;

export function LocationPicker({ areas, onResolve, compact = false, label }: Props) {
  useT();
  const [point, setPoint] = useState<GeoPoint | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);
  const [detecting, setDetecting] = useState(false);
  const [matched, setMatched] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  /** Resolve a point into address + area, honouring only the latest request. */
  const resolve = async (next: GeoPoint) => {
    const seq = ++seqRef.current;
    setPoint(next);
    const geo = await reverseGeocode(next);
    if (seq !== seqRef.current) return; // superseded by a newer drag/tap
    const area = matchArea(areas, geo);
    setMatched(area ? `${area.city} · ${area.name}` : null);
    onResolve({ point: next, address: addressText(geo), city: geo.city, area });
  };

  const detect = async () => {
    setDetecting(true);
    setError(null);
    try {
      const pos = await requestCurrentPosition();
      setRecenterKey((k) => k + 1);
      await resolve(pos);
    } catch (e) {
      setError(e instanceof GeoError && e.kind === 'denied' ? en.auth.locationDenied : en.auth.locationUnavailable);
      setPoint(null);
    } finally {
      setDetecting(false);
    }
  };

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label ?? en.auth.locationTitle}</Text>

      <Pressable
        accessibilityRole="button"
        onPress={() => void detect()}
        disabled={detecting}
        style={[styles.detectButton, error != null && styles.detectError]}
      >
        <Ionicons
          name={detecting ? 'hourglass' : 'navigate'}
          size={18}
          color={error != null ? Colors.light.danger : Colors.light.primary}
        />
        <Text style={[styles.detectText, error != null && styles.detectTextError]}>
          {detecting ? en.auth.locationDetecting : en.auth.locationUseMy}
        </Text>
      </Pressable>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : point ? (
        <>
          {compact ? null : (
            <View style={styles.mapFrame}>
              <LocationMap point={point} recenterKey={recenterKey} onChange={(p) => void resolve(p)} />
            </View>
          )}
          {matched ? (
            <View style={styles.areaChip}>
              <Ionicons name="location" size={14} color={Colors.light.primaryDark} />
              <Text style={styles.areaChipText}>
                {en.auth.areaMatched}
                {matched}
              </Text>
            </View>
          ) : null}
          {compact ? null : <Text style={styles.hint}>{en.auth.locationPickOnMap}</Text>}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.half },
  fieldLabel: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Colors.light.textMuted,
  },
  detectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: Touch.min,
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.light.tint,
  },
  detectError: {
    borderColor: Colors.light.danger,
    backgroundColor: Colors.light.card,
  },
  detectText: {
    ...TypeScale.body,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primaryDark,
  },
  detectTextError: { color: Colors.light.danger },
  errorText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.danger,
  },
  mapFrame: {
    height: MAP_HEIGHT,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.light.border,
    ...Elevation.lift,
  },
  areaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    alignSelf: 'flex-start',
    backgroundColor: Colors.light.tint,
    borderWidth: 1,
    borderColor: Colors.light.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  areaChipText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primaryDark,
  },
  hint: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
});