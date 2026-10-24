import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import { Colors } from '@/constants/theme';
import type { GeoPoint } from '@/lib/geolocation';

/**
 * Native (Android/iOS) picking map for the business-profile location field.
 * `point` is the live marker position; the map only recentres on that point
 * when `recenterKey` changes (a fresh detection), so the user can freely drag
 * the pin without being fought by re-centering. Marker drag / map tap both
 * report a new coordinate via `onChange`.
 */

interface Props {
  point: GeoPoint;
  recenterKey: number;
  onChange: (point: GeoPoint) => void;
}

const DELTA = 0.008; // ~street level around a city block

export function LocationMap({ point, recenterKey, onChange }: Props) {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    const region: Region = {
      latitude: point.latitude,
      longitude: point.longitude,
      latitudeDelta: DELTA,
      longitudeDelta: DELTA,
    };
    mapRef.current?.animateToRegion(region, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterKey]);

  const toGeo = ({ latitude, longitude }: { latitude: number; longitude: number }): GeoPoint => ({
    latitude,
    longitude,
  });

  return (
    <View style={styles.fill} accessibilityLabel="Location map">
      <MapView
        ref={mapRef}
        style={styles.fill}
        showsUserLocation
        showsMyLocationButton
        initialRegion={{
          latitude: point.latitude,
          longitude: point.longitude,
          latitudeDelta: DELTA,
          longitudeDelta: DELTA,
        }}
        onPress={(e) => onChange(toGeo(e.nativeEvent.coordinate))}
      >
        <Marker
          coordinate={point}
          draggable
          tracksViewChanges={false}
          onDragEnd={(e) => onChange(toGeo(e.nativeEvent.coordinate))}
        />
      </MapView>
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
});