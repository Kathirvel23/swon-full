import { Ionicons } from '@expo/vector-icons';
import { useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LocationMap } from '@/components/LocationMap';
import type { AreaOption } from '@/components/LocationPicker';
import { Colors, Elevation, Fonts, Radius, Spacing } from '@/constants/theme';
import { activeMessages as en } from '@/i18n';
import {
  distanceKm,
  matchArea,
  requestCurrentPosition,
  reverseGeocode,
  type GeoPoint,
} from '@/lib/geolocation';

/**
 * Alternate spellings people actually type (old names, dataset spellings).
 * Search matches the catalog name OR the name this maps to, so "Bombay"
 * finds Mumbai and "Trichy" finds Tiruchirappalli.
 */
const SEARCH_ALIASES: Record<string, string> = {
  bombay: 'Mumbai', calcutta: 'Kolkata', madras: 'Chennai', bangalore: 'Bengaluru',
  mysore: 'Mysuru', mangalore: 'Mangaluru', cochin: 'Kochi', ernakulam: 'Kochi',
  trivandrum: 'Thiruvananthapuram', calicut: 'Kozhikode', trichy: 'Tiruchirappalli',
  trichinopoly: 'Tiruchirappalli', tanjore: 'Thanjavur', ooty: 'Udhagamandalam',
  tuticorin: 'Thoothukudi', pondicherry: 'Puducherry', gurgaon: 'Gurugram',
  vizag: 'Visakhapatnam', poona: 'Pune', baroda: 'Vadodara', banaras: 'Varanasi',
  allahabad: 'Allahabad', prayagraj: 'Allahabad', haora: 'Howrah', nasik: 'Nashik',
  belgaum: 'Belagavi', shimoga: 'Shivamogga', gulbarga: 'Kalaburagi', tumkur: 'Tumakuru',
};

/**
 * Searchable area field — the one input every form uses to say WHERE.
 *
 * The catalog now carries ~240 Indian cities (tier 1–5) plus the seeded
 * Coimbatore/Tiruppur localities, so a plain dropdown was unusable: people
 * had to scroll hundreds of rows. This shows a search box, filters as you
 * type (city or locality), and offers "use my current location" which drops
 * the pin on the nearest catalog area.
 *
 * The value written to the form is always an existing Area publicId — the
 * backend still validates it, nothing is invented.
 */

/** "Anna Nagar, Coimbatore" — but "Coimbatore, Coimbatore" reads badly. */
export function areaLabel(a: AreaOption): string {
  return a.name === a.city ? a.city : `${a.name}, ${a.city}`;
}

type Props = {
  label: string;
  value?: string;
  areas: AreaOption[];
  onChange: (areaId: string, area: AreaOption) => void;
  placeholder?: string;
  error?: string;
  help?: string;
  /** Hide the GPS row (e.g. while editing an existing job on a desk). */
  allowLocate?: boolean;
};

export function AreaSearch({
  label,
  value,
  areas,
  onChange,
  placeholder = 'Search city or area',
  error,
  help,
  allowLocate = true,
}: Props) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  // Pinned location: shows a live map so the user can drag the pin if the GPS
  // fix (or the nearest-area guess) landed somewhere wrong.
  const [pin, setPin] = useState<GeoPoint | null>(null);
  const [near, setNear] = useState<AreaOption | null>(null);
  // Straight-line km from the pin to the matched area, shown on the confirm
  // button so a wrong guess is obvious instead of silently accepted.
  const [nearKm, setNearKm] = useState<number | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);
  const pinSeq = useRef(0);
  const inputRef = useRef<TextInput>(null);

  const selected = useMemo(() => areas.find((a) => a.publicId === value), [areas, value]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const alias = SEARCH_ALIASES[q];
    const base = q
      ? areas.filter((a) => {
          const hay = `${a.city} ${a.name}`.toLowerCase();
          return hay.includes(q) || (alias != null && a.city === alias);
        })
      : areas;
    // Selected city first, then alphabetical — the list stays predictable.
    return [...base].sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
  }, [areas, query]);

  const shown = results.slice(0, 80);

  const close = () => {
    setOpen(false);
    setQuery('');
    setLocateError(null);
    setPin(null);
    setNear(null);
    setNearKm(null);
  };

  const pick = (a: AreaOption) => {
    onChange(a.publicId, a);
    close();
  };

  /** Pin moved (fresh GPS fix or a drag) → snap to the nearest catalog area. */
  const resolvePin = async (point: GeoPoint) => {
    const seq = ++pinSeq.current;
    setPin(point);
    setLocateError(null);
    const geo = await reverseGeocode(point);
    if (seq !== pinSeq.current) return; // superseded by a newer drag
    const area = matchArea(areas, geo, point) as AreaOption | null;
    setNear(area);
    setNearKm(
      area && typeof area.lat === 'number' && typeof area.lng === 'number'
        ? distanceKm(point, { latitude: area.lat, longitude: area.lng })
        : null,
    );
    if (!area) setLocateError(en.auth.locationNoMatch);
  };

  const locate = async () => {
    setLocating(true);
    setLocateError(null);
    try {
      const pos = await requestCurrentPosition();
      setRecenterKey((k) => k + 1);
      await resolvePin(pos);
    } catch {
      setLocateError(en.auth.locationUnavailable);
      setPin(null);
      setNear(null);
      setNearKm(null);
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected ? areaLabel(selected) : placeholder}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.box, pressed && styles.boxPressed, !!error && styles.boxError]}
      >
        <Ionicons name="location-outline" size={17} color={Colors.light.textMuted} />
        <Text numberOfLines={1} style={[styles.boxText, !selected && styles.placeholder]}>
          {selected ? areaLabel(selected) : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={Colors.light.textMuted} />
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {help ? <Text style={styles.help}>{help}</Text> : null}

      <Modal visible={open} animationType="slide" transparent onRequestClose={close}>
        <View style={styles.backdrop}>
          {/* Android 15 draws edge-to-edge, so adjustResize no longer shrinks
              the window — without this the keyboard sat on top of the results
              and the host typed blind. */}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.kav}
          >
            <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Pressable onPress={close} hitSlop={10} accessibilityLabel={en.common.close}>
                <Ionicons name="close" size={22} color={Colors.light.text} />
              </Pressable>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={17} color={Colors.light.textMuted} />
              <TextInput
                ref={inputRef}
                value={query}
                onChangeText={setQuery}
                placeholder={placeholder}
                placeholderTextColor={Colors.light.textMuted}
                autoFocus
                autoCorrect={false}
                style={styles.searchInput}
                accessibilityLabel={placeholder}
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color={Colors.light.textMuted} />
                </Pressable>
              ) : null}
            </View>

            {allowLocate ? (
              <Pressable
                onPress={() => void locate()}
                disabled={locating}
                accessibilityRole="button"
                style={({ pressed }) => [styles.locateRow, pressed && styles.locatePressed]}
              >
                <View style={styles.locateIcon}>
                  <Ionicons
                    name={locating ? 'hourglass-outline' : 'navigate'}
                    size={16}
                    color={Colors.light.primary}
                  />
                </View>
                <Text style={styles.locateText}>
                  {locating ? en.auth.locationDetecting : en.auth.locationUseMy}
                </Text>
              </Pressable>
            ) : null}

            {locateError ? <Text style={styles.error}>{locateError}</Text> : null}

            {pin ? (
              <View style={styles.mapBlock}>
                <View style={styles.mapFrame}>
                  <LocationMap
                    point={pin}
                    recenterKey={recenterKey}
                    onChange={(p) => void resolvePin(p)}
                  />
                </View>
                {near ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => pick(near)}
                    style={({ pressed }) => [styles.confirm, pressed && styles.confirmPressed]}
                  >
                    <Text style={styles.confirmText} numberOfLines={1}>
                      {nearKm != null
                        ? `Use ${areaLabel(near)} · ${nearKm < 1 ? 'under 1 km' : `${Math.round(nearKm)} km`}`
                        : `Use ${areaLabel(near)}`}
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color={Colors.light.surface} />
                  </Pressable>
                ) : null}
                <Text style={styles.help}>{en.auth.locationPickOnMap}</Text>
              </View>
            ) : null}

            <ScrollView
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {shown.length === 0 ? (
                <Text style={styles.empty}>{en.auth.noAreaFound}</Text>
              ) : (
                shown.map((a) => {
                  const on = a.publicId === value;
                  return (
                    <Pressable
                      key={a.publicId}
                      onPress={() => pick(a)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && styles.rowPressed]}
                    >
                      <View style={styles.rowCopy}>
                        <Text style={[styles.rowName, on && styles.rowNameOn]} numberOfLines={1}>
                          {a.name === a.city ? a.city : a.name}
                        </Text>
                        {a.name === a.city ? null : (
                          <Text style={styles.rowCity} numberOfLines={1}>
                            {a.city}
                          </Text>
                        )}
                      </View>
                      {on ? (
                        <Ionicons name="checkmark-circle" size={18} color={Colors.light.accentInk} />
                      ) : null}
                    </Pressable>
                  );
                })
              )}
              {results.length > shown.length ? (
                <Text style={styles.more}>
                  {`${results.length - shown.length} more — type to narrow down`}
                </Text>
              ) : null}
            </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: {
    fontFamily: Fonts.bodySemi,
    fontSize: 12.5,
    color: Colors.light.textMuted,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  boxPressed: { opacity: 0.8 },
  boxError: { borderColor: Colors.light.danger },
  boxText: { flex: 1, minWidth: 0, fontFamily: Fonts.bodySemi, fontSize: 14, color: Colors.light.text },
  placeholder: { color: Colors.light.textMuted, fontFamily: Fonts.body },
  error: { fontFamily: Fonts.body, fontSize: 12, color: Colors.light.danger },
  help: { fontFamily: Fonts.body, fontSize: 11.5, color: Colors.light.textMuted },

  backdrop: { flex: 1, backgroundColor: 'rgba(9,24,43,0.45)', justifyContent: 'flex-end' },
  kav: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '86%',
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: Colors.light.surface,
    ...Elevation.sheet,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sheetTitle: { fontFamily: Fonts.bodyBold, fontSize: 16, color: Colors.light.text },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.backgroundElement,
  },
  searchInput: { flex: 1, minWidth: 0, padding: 0, fontFamily: Fonts.body, fontSize: 14, color: Colors.light.text },
  locateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    marginTop: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  locatePressed: { opacity: 0.7 },
  locateIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  locateText: { fontFamily: Fonts.bodyBold, fontSize: 13, color: Colors.light.primary },
  mapBlock: { gap: 8, marginTop: 10 },
  mapFrame: {
    height: 168,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  confirm: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.primary,
  },
  confirmPressed: { opacity: 0.85 },
  confirmText: { fontFamily: Fonts.bodyBold, fontSize: 13.5, color: Colors.light.surface },
  list: { marginTop: 4, flexShrink: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  rowOn: { backgroundColor: Colors.light.accentTint },
  rowPressed: { opacity: 0.7 },
  rowCopy: { flex: 1, minWidth: 0 },
  rowName: { fontFamily: Fonts.bodySemi, fontSize: 14, color: Colors.light.text },
  rowNameOn: { fontFamily: Fonts.bodyBold },
  rowCity: { fontFamily: Fonts.body, fontSize: 11.5, color: Colors.light.textMuted },
  empty: { paddingVertical: 18, textAlign: 'center', fontFamily: Fonts.body, color: Colors.light.textMuted },
  more: { paddingVertical: 12, textAlign: 'center', fontFamily: Fonts.body, fontSize: 11.5, color: Colors.light.textMuted },
});
