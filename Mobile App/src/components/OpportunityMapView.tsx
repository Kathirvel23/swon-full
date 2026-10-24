import { forwardRef, useCallback, useImperativeHandle, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  type LatLng,
  type MapViewProps,
  type Region,
} from 'react-native-maps';

import { Colors, Elevation, Fonts, MapStyle, statusColors } from '@/constants/theme';
import type { JobStatus } from '@/api/jobs';
import { cameraToRegion, type MapCamera } from '@/lib/mapRegion';

/**
 * Map layer of the map-first explore screen (H5). Android renders Google
 * Maps (key injected at build time via app.config.js → react-native-maps
 * config plugin); iOS renders Apple Maps (no key). The web build never
 * renders this component — the screen falls back to the classic list there.
 *
 * Markers are custom child views (not platform pin images): one SWON chip per
 * opportunity, tinted with the design-token status pair and showing how many
 * seats are still open — availability is readable without tapping (§ spec E).
 * Selection is a ring + scale; camera moves are imperative so panning/zooming
 * by the user is never fought by re-renders.
 */

export interface MapMarkerSpec {
  id: string;
  coordinate: LatLng;
  status: JobStatus;
  /** headcount still open (0 = fully staffed) — drawn inside the pin */
  seatsLeft: number;
  /** spoken label — the pin text is intentionally minimal */
  label: string;
  /**
   * Pay shown inside the pin bubble (prototype `.pin` reads "₹700 · 6 seats").
   * Rendered by the web map; the native pin keeps its seat-count chip, so this
   * is optional there and nothing about the Android/iOS pin changes.
   */
  payLabel?: string;
}

export interface OpportunityMapViewHandle {
  /** smooth camera move to a computed camera (see fitCamera) */
  animateTo: (camera: MapCamera) => void;
  /** frame specific points with pixel edge padding (keeps the sheet clear) */
  fitTo: (
    points: LatLng[],
    padding: { top: number; right: number; bottom: number; left: number },
  ) => void;
}

interface Props {
  markers: MapMarkerSpec[];
  selectedId: string | null;
  initialCamera: MapCamera;
  /** stage viewport in px — zoom→delta conversions use the real size */
  viewport: { width: number; height: number };
  locationGranted: boolean;
  onMarkerPress: (id: string) => void;
  onMapPress: () => void;
  /** Android fires this with the device fix; screen stores it for recenter */
  onUserLocationChange?: (coordinate: LatLng) => void;
}

/** status pair → pin styling, with the theme's neutral fallback for strays. */
function pinStyleFor(status: JobStatus): { bg: string; fg: string } {
  const c = statusColors(status, 'light');
  return { bg: c.bg, fg: c.fg };
}

function Pin({ marker, selected }: { marker: MapMarkerSpec; selected: boolean }) {
  const idle = pinStyleFor(marker.status);
  const bg = selected ? Colors.light.primary : idle.bg;
  const fg = selected ? Colors.light.onPrimary : idle.fg;
  return (
    <View style={[styles.pinAnchor, selected && styles.pinSelected]} accessibilityLabel={marker.label}>
      <View style={[styles.pinBubble, { backgroundColor: bg }]}>
        <Text style={[styles.pinText, { color: fg }]} numberOfLines={1}>
          {marker.seatsLeft > 0 ? String(marker.seatsLeft) : '0'}
        </Text>
      </View>
      <View style={[styles.pinTail, { borderTopColor: bg }]} />
    </View>
  );
}

export const OpportunityMapView = forwardRef<OpportunityMapViewHandle, Props>(
  (
    { markers, selectedId, initialCamera, viewport, locationGranted, onMarkerPress, onMapPress, onUserLocationChange },
    ref,
  ) => {
    const mapRef = useRef<MapView | null>(null);

    const toRegion = useCallback(
      (camera: MapCamera): Region => cameraToRegion(camera, viewport),
      [viewport],
    );

    useImperativeHandle(
      ref,
      () => ({
        animateTo: (camera) => {
          mapRef.current?.animateToRegion(toRegion(camera), 320);
        },
        fitTo: (points, padding) => {
          if (points.length === 0) return;
          mapRef.current?.fitToCoordinates(points, { edgePadding: padding, animated: true });
        },
      }),
      [toRegion],
    );

    // user fix → screen stores it; guarded so a stray event can't crash a release build
    const handleUserLocation = useCallback(
      (event: { nativeEvent: { coordinate?: LatLng } }) => {
        const coordinate = event.nativeEvent.coordinate;
        if (coordinate && onUserLocationChange) onUserLocationChange(coordinate);
      },
      [onUserLocationChange],
    );

    const shared: MapViewProps = {
      style: StyleSheet.absoluteFill,
      initialRegion: toRegion(initialCamera),
      showsUserLocation: locationGranted,
      showsMyLocationButton: false, // SWON's own recenter FAB sits above the sheet
      showsCompass: false,
      zoomControlEnabled: false,
      loadingEnabled: true,
      loadingIndicatorColor: Colors.light.primary,
      loadingBackgroundColor: Colors.light.background,
      customMapStyle: Platform.OS === 'android' ? [...MapStyle] : undefined,
      onPress: onMapPress,
      onUserLocationChange: handleUserLocation,
    };

    return (
      <MapView
        {...shared}
        ref={mapRef}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      >
        {markers.map((marker) => {
          const selected = marker.id === selectedId;
          return (
            // remount on selection change so tracksViewChanges can stay off
            <Marker
              key={`${marker.id}:${selected ? 'sel' : 'idle'}`}
              coordinate={marker.coordinate}
              zIndex={selected ? 10 : 1}
              anchor={{ x: 0.5, y: 0.9 }}
              tracksViewChanges={false}
              onPress={() => onMarkerPress(marker.id)}
              {...(Platform.OS === 'ios' ? { stopPropagation: true } : {})}
            >
              <Pin marker={marker} selected={selected} />
            </Marker>
          );
        })}
      </MapView>
    );
  },
);

OpportunityMapView.displayName = 'OpportunityMapView';

const styles = StyleSheet.create({
  pinAnchor: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  pinSelected: {
    borderWidth: 3,
    borderColor: Colors.light.primary,
    borderRadius: 24,
    padding: 3,
    marginBottom: -3,
    backgroundColor: Colors.light.card,
    ...Elevation.lift,
  },
  pinBubble: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2.5,
    borderColor: Colors.light.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  pinText: {
    fontFamily: Fonts.display,
    fontSize: 12,
    fontWeight: '800',
  },
  pinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
});
