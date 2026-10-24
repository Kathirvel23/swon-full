import { photoSourceForCategory } from '@/constants/jobPhotos';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  PanResponder,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { errorMessage } from '@/api/client';
import { jobsApi, type JobCard } from '@/api/jobs';
import { areaPointFor } from '@/constants/areaGeo';
import { Sheet } from '@/components/feedback';
import { OpportunityCard } from '@/components/marketplace';
import {
  OpportunityMapView,
  type MapMarkerSpec,
  type OpportunityMapViewHandle,
} from '@/components/OpportunityMapView';
import { Skeleton } from '@/components/motion';
import { Button, Screen } from '@/components/screen';
import { Chip, SearchBar, StatusChip, type AccentTone } from '@/components/ui';
import { Colors, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import {
  DEFAULT_CAMERA,
  deconflictPoint,
  nearestSnap,
  snapOffsets,
  toMapLatLng,
  type LatLng,
  type SheetSnap,
} from '@/lib/mapRegion';

/**
 * Wave 3 (H5) worker discovery feed — remodeled map-first (Rapido-style
 * interaction, SWON design language): a full-stage Google/Apple map carries
 * one status-tinted pin per opportunity (seats-open count inside), a floating
 * location chip + recenter FAB sit above a draggable three-state bottom sheet
 * (collapsed prompt → half search+chips → expanded scrollable list). Markers
 * and cards are the SAME data and handlers as before: same `jobsApi.feed`
 * queries, same search/sort/category filters, same `.opp` cards, same
 * `/job/[publicId]` detail route (apply + KYC gates live there, untouched).
 *
 * Privacy (§18): the API never returns coordinates to workers — pins plot the
 * service-area CENTROID only (see constants/areaGeo.ts), never a job address.
 * The device's own location stays on-device (react-native-maps user-location
 * dot; nothing is sent to the API).
 *
 * The web build has no native map: it renders the classic scroll list.
 */

/** header block height that stays visible in the collapsed state */
const COLLAPSED_SHEET_H = 132;
/** px of vertical travel before a header drag claims the gesture */
const MIN_DRAG_PX = 6;

/** Category icon/tone for the card placeholder (photos come from jobPhotos). */
function tileFor(
  name: string,
  index: number,
): { icon: keyof typeof Ionicons.glyphMap; tone: AccentTone } {
  const n = name.toLowerCase();
  if (n.includes('construc')) return { icon: 'construct', tone: 'orange' };
  if (n.includes('warehou') || n.includes('logistic') || n.includes('load')) {
    return { icon: 'cube', tone: 'yellow' };
  }
  if (n.includes('deliver')) return { icon: 'bicycle', tone: 'blue' };
  if (n.includes('event')) return { icon: 'sparkles', tone: 'lavender' };
  if (n.includes('clean') || n.includes('housekeep')) return { icon: 'brush', tone: 'green' };
  if (n.includes('kitchen') || n.includes('cater') || n.includes('food')) {
    return { icon: 'restaurant', tone: 'coral' };
  }
  const fallback: { icon: keyof typeof Ionicons.glyphMap; tone: AccentTone }[] = [
    { icon: 'briefcase', tone: 'blue' },
    { icon: 'people', tone: 'lavender' },
    { icon: 'business', tone: 'amber' },
    { icon: 'shirt', tone: 'coral' },
    { icon: 'layers', tone: 'green' },
  ];
  return fallback[index % fallback.length];
}

const paySuffixFor = (payType: JobCard['payType']): string =>
  payType === 'HOUR' ? '/ hour' : payType === 'DAY' ? '/ day' : 'total';

type FactTone = 'muted' | 'success' | 'warning' | 'danger';

const FACT_COLORS: Record<FactTone, string> = {
  muted: Colors.light.textMuted,
  success: Colors.light.success,
  warning: Colors.light.warning,
  danger: Colors.light.danger,
};

/**
 * Distance, seats and pay live on the card now (prototype `.opp`), so this
 * strip carries only what the card cannot: eligibility badges + welfare.
 */
function JobFacts({ job }: { job: JobCard }) {
  useT();
  const badges = job.viewerBadges;
  const facts: { icon: keyof typeof Ionicons.glyphMap; text: string; tone: FactTone }[] = [];
  if (badges) {
    facts.push({
      icon: 'shield-checkmark-outline',
      text: badges.kycOk ? en.jobs.badgeKycOk : en.jobs.badgeNoKyc,
      tone: badges.kycOk ? 'success' : 'warning',
    });
    facts.push({
      icon: 'ribbon-outline',
      text: badges.matchesSkills ? en.jobs.badgeSkills : en.jobs.badgeNoSkills,
      tone: badges.matchesSkills ? 'success' : 'danger',
    });
  }
  if (job.welfare.length > 0) {
    facts.push({
      icon: 'gift-outline',
      text: job.welfare.map((w) => w.label).join(' · '),
      tone: 'muted',
    });
  }
  if (facts.length === 0) return null;
  return (
    <View style={styles.facts} accessibilityLabel="Eligibility and welfare">
      {facts.map((f) => (
        <View key={f.text} style={styles.fact}>
          <Ionicons name={f.icon} size={13} color={FACT_COLORS[f.tone]} />
          <Text
            style={[styles.factText, f.tone !== 'muted' && { color: FACT_COLORS[f.tone] }]}
            numberOfLines={2}
          >
            {f.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Prototype `.btn.sm.on-dark` — topbar action (the shared Button has no sm size). */
function FiltersButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Filters"
      onPress={onPress}
      style={({ pressed }) => [styles.filtersBtn, pressed && styles.pressed]}
    >
      <Ionicons name="options-outline" size={16} color={Colors.light.primary} />
      <Text style={styles.filtersBtnText}>{en.common.filters}</Text>
    </Pressable>
  );
}

/**
 * Marker→sheet preview (spec E): status, title, host, pay, place, day/time,
 * seats left and the single action into the existing detail/apply route.
 */
function SelectedCard({
  job,
  onClose,
  onViewDetail,
}: {
  job: JobCard;
  onClose: () => void;
  onViewDetail: () => void;
}) {
  useT();
  const seatsLeft = Math.max(job.headcountRequired - job.hiredCount, 0);
  return (
    <View style={styles.selectedCard}>
      <View style={styles.selectedTop}>
        <StatusChip status={job.status} size="sm" />
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close preview"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Ionicons name="close-circle" size={22} color={Colors.light.textMuted} />
        </Pressable>
      </View>
      <Text numberOfLines={1} style={styles.selectedTitle}>
        {job.title}
      </Text>
      <Text numberOfLines={1} style={styles.selectedMeta}>
        {job.employer.orgName} · {Math.round(job.payAmountPaise / 100)}
        {paySuffixFor(job.payType)} · {job.area.name}, {job.city}
      </Text>
      <Text numberOfLines={1} style={styles.selectedMeta}>
        {job.startsOn} · {job.dayStartTime}–{job.dayEndTime} ·{' '}
        {seatsLeft > 0 ? `${seatsLeft} ${en.jobs.slots}` : en.jobs.status.FILLED} ·{' '}
        {job.distanceKm != null && job.distanceKm > 0
          ? en.jobs.distanceKm(job.distanceKm)
          : en.jobs.sameArea}
      </Text>
      <Button label={en.jobs.viewDetail} onPress={onViewDetail} />
    </View>
  );
}

export default function JobsFeedScreen() {
  useT();
  const router = useRouter();
  const { q: qParam } = useLocalSearchParams<{ q?: string }>();
  const [q, setQ] = useState(typeof qParam === 'string' ? qParam : '');
  // Param→state sync (staleness fix): re-pushing ?q= on an already-mounted
  // instance must update the live search. Derived-state pattern (conditional
  // on the previous param — no effect loop, no extra render pass in prod).
  const [prevQParam, setPrevQParam] = useState<string | undefined>(
    typeof qParam === 'string' ? qParam : undefined,
  );
  if ((typeof qParam === 'string' ? qParam : undefined) !== prevQParam) {
    setPrevQParam(typeof qParam === 'string' ? qParam : undefined);
    setQ(typeof qParam === 'string' ? qParam : '');
  }
  const [sort, setSort] = useState<'DATE_DESC' | 'PAY_DESC'>('DATE_DESC');
  const [category, setCategory] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const feed = useQuery({
    queryKey: ['jobs-feed', q, sort],
    queryFn: () => jobsApi.feed({ q: q || undefined, sort }),
    retry: 1,
  });
  // unfiltered page — same cache key Home uses, so the chips cost no extra call
  const catalog = useQuery({
    queryKey: ['jobs-feed', '', 'DATE_DESC'],
    queryFn: () => jobsApi.feed({ sort: 'DATE_DESC' }),
    retry: 1,
  });

  const counts = new Map<string, number>();
  for (const job of catalog.data ?? []) {
    counts.set(job.category.name, (counts.get(job.category.name) ?? 0) + 1);
  }
  const chipCategories = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name]) => name);

  const loaded = useMemo(() => feed.data ?? [], [feed.data]);
  const items = useMemo(
    () => (category == null ? loaded : loaded.filter((j) => j.category.name === category)),
    [loaded, category],
  );
  const city = loaded[0]?.city;
  const sub =
    city != null && loaded.length > 0 ? `${loaded.length} open roles around ${city}` : null;

  const pickCategory = (name: string | null) => {
    setCategory(name);
    setFiltersOpen(false);
  };

  // ---------------------------------------------------------------- markers
  // one pin per job at its service-area centroid (§18-coarse); jobs outside
  // the seeded launch areas simply stay list-only — never faked on the map.
  const { markers, markerPoints } = useMemo(() => {
    const groups = new Map<string, JobCard[]>();
    for (const job of items) {
      if (!areaPointFor(job.area.publicId)) continue;
      const group = groups.get(job.area.publicId) ?? [];
      group.push(job);
      groups.set(job.area.publicId, group);
    }
    const specs: MapMarkerSpec[] = [];
    const points: LatLng[] = [];
    for (const [areaId, jobs] of groups) {
      const base = areaPointFor(areaId);
      if (!base) continue;
      jobs.forEach((job, index) => {
        const point = deconflictPoint(base, index, jobs.length);
        const seatsLeft = Math.max(job.headcountRequired - job.hiredCount, 0);
        points.push(point);
        specs.push({
          id: job.publicId,
          coordinate: toMapLatLng(point),
          status: job.status,
          seatsLeft,
          label: `${job.title} — ${job.area.name}, ${job.city}, ${seatsLeft} ${en.jobs.slots}`,
          // prototype `.pin` shows the pay in the bubble (the web pin renders it)
          payLabel: `₹${Math.round(job.payAmountPaise / 100)}`,
        });
      });
    }
    return { markers: specs, markerPoints: points };
  }, [items]);

  // ------------------------------------------------------------ map stage
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const mapRef = useRef<OpportunityMapViewHandle>(null);
  const halfHeight = Math.max(Math.round(stage.height * 0.55), COLLAPSED_SHEET_H + 80);
  const offsets = useMemo(
    () => snapOffsets(stage.height, halfHeight, COLLAPSED_SHEET_H),
    [stage.height, halfHeight],
  );
  const [snap, setSnap] = useState<SheetSnap>('half');
  // Animated value as stable state (not a ref) — the compiler lint forbids
  // reading ref.current during render; both are stable across renders.
  const [translateY] = useState(() => new Animated.Value(0));
  // drag origin as a plain mutable box (not a React ref): the PanResponder
  // closures read it at gesture time, and the hooks lint treats refs captured
  // inside useMemo-built responders as render reads.
  const [dragBase] = useState(() => ({ current: 0 }));

  const snapTo = useCallback(
    (target: SheetSnap) => {
      Animated.timing(translateY, {
        toValue: offsets[target],
        duration: 200,
        useNativeDriver: false, // sheet translate — JS-driven, re-render-free
      }).start(({ finished }) => {
        if (finished) {
          dragBase.current = offsets[target];
          setSnap(target);
        }
      });
    },
    [dragBase, offsets, translateY],
  );

  // vertical drags from the header (or a focused search field) resize the
  // sheet; taps and horizontal swipes pass through — the list scrolls via its
  // own ScrollView and the map owns every touch outside the sheet footprint.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_e, g) =>
          Math.abs(g.dy) > MIN_DRAG_PX && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          Keyboard.dismiss();
          translateY.stopAnimation((value) => {
            dragBase.current = value;
          });
        },
        onPanResponderMove: (_e, g) => {
          translateY.setValue(
            Math.min(Math.max(dragBase.current + g.dy, 0), offsets.collapsed),
          );
        },
        onPanResponderRelease: (_e, g) => {
          const current = Math.min(Math.max(dragBase.current + g.dy, 0), offsets.collapsed);
          snapTo(nearestSnap(current, offsets, snap));
        },
        onPanResponderTerminate: () => snapTo(snap),
      }),
    [dragBase, offsets, snap, snapTo, translateY],
  );

  // The sheet must OPEN at 'half' — the map is the hero of this screen.
  // translateY starts at 0 (= the fully expanded offset), and `snap` only says
  // 'half'; without this the first paint buries the map under a full-height
  // sheet until the user drags it. One-shot on the first stage measurement;
  // every later move is driven by drags / snapTo(). dragBase needs no sync
  // here: every gesture re-reads it from translateY on grant (stopAnimation).
  const sheetPositioned = useRef(false);
  useEffect(() => {
    if (sheetPositioned.current || stage.height === 0) return;
    sheetPositioned.current = true;
    translateY.setValue(offsets.half);
  }, [stage.height, offsets, translateY]);

  /** pixel padding that keeps the camera framing clear of the visible sheet. */
  const paddingFor = useCallback(
    (target: SheetSnap) => ({
      top: 110,
      right: 64,
      bottom: stage.height - offsets[target] + 56,
      left: 64,
    }),
    [offsets, stage.height],
  );

  const markerPointFor = useCallback(
    (id: string): LatLng | null => {
      const index = markers.findIndex((m) => m.id === id);
      return index >= 0 ? (markerPoints[index] ?? null) : null;
    },
    [markers, markerPoints],
  );

  // marker tap: highlight + show it in the sheet (expands a collapsed sheet,
  // otherwise the current sheet state is preserved) + bring it into frame
  const selectFromMap = useCallback(
    (id: string) => {
      const target: SheetSnap = snap === 'collapsed' ? 'half' : snap;
      setSelectedId(id);
      if (target !== snap) snapTo(target);
      const point = markerPointFor(id);
      if (point) mapRef.current?.fitTo([toMapLatLng(point)], paddingFor(target));
    },
    [markerPointFor, paddingFor, snap, snapTo],
  );

  // card tap: select its marker + bring it into frame; sheet state untouched
  const selectFromCard = useCallback(
    (id: string) => {
      setSelectedId(id);
      const point = markerPointFor(id);
      if (point) mapRef.current?.fitTo([toMapLatLng(point)], paddingFor(snap));
    },
    [markerPointFor, paddingFor, snap],
  );

  // reframe whenever the result set itself changes (first load, search, chips)
  const markersSignature = markers.map((m) => m.id).join(',');
  useEffect(() => {
    if (!markersSignature || stage.height === 0) return;
    if (markerPoints.length > 0) {
      mapRef.current?.fitTo(markerPoints.map(toMapLatLng), paddingFor('half'));
    }
  }, [markersSignature, stage.height, markerPoints, paddingFor]);

  // ------------------------------------------------------------- location
  const [locationGranted, setLocationGranted] = useState(false);
  const userPoint = useRef<LatLng | null>(null);

  const checkLocationPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') return false;
    try {
      return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
    } catch {
      return false;
    }
  }, []);

  // silently pick up an ALREADY-granted permission on mount (no prompt)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    void checkLocationPermission().then((ok) => setLocationGranted(ok));
  }, [checkLocationPermission]);

  const recenter = useCallback(async () => {
    // Web has no PermissionsAndroid — ask the browser for the fix instead
    // (same contract: denied → explain, granted → frame the location).
    if (Platform.OS === 'web') {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        showAlert(en.jobs.locationDenied);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const point: LatLng = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          userPoint.current = point;
          setLocationGranted(true);
          mapRef.current?.fitTo([toMapLatLng(point)], paddingFor(snap));
        },
        () => showAlert(en.jobs.locationDenied),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
      );
      return;
    }
    let granted = await checkLocationPermission();
    if (!granted) {
      try {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        granted = result === PermissionsAndroid.RESULTS.GRANTED;
      } catch {
        granted = false;
      }
      setLocationGranted(granted);
      if (!granted) {
        showAlert(en.jobs.locationDenied);
        return;
      }
    }
    // the blue dot renders natively; the camera needs a fix (arrives via
    // onUserLocationChange right after permission) — first tap may just arm it
    const point = userPoint.current;
    if (point) mapRef.current?.fitTo([toMapLatLng(point)], paddingFor(snap));
  }, [checkLocationPermission, paddingFor, snap]);

  // ----------------------------------------------------------- shared list
  const openDetail = (publicId: string) =>
    router.push({ pathname: '/job/[publicId]', params: { publicId } });

  const listBody = (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel="Sort"
        contentContainerStyle={styles.chipRow}
      >
        <Chip
          label={en.jobs.sortDate}
          selected={sort === 'DATE_DESC'}
          onPress={() => setSort('DATE_DESC')}
        />
        <Chip
          label={en.jobs.sortPay}
          selected={sort === 'PAY_DESC'}
          onPress={() => setSort('PAY_DESC')}
        />
        <Chip label="All" selected={category == null} onPress={() => pickCategory(null)} />
        {chipCategories.map((name) => (
          <Chip
            key={name}
            label={name}
            selected={category === name}
            onPress={() => pickCategory(category === name ? null : name)}
          />
        ))}
      </ScrollView>

      {feed.isError ? (
        <View style={styles.errorRow}>
          <Text style={styles.errorText}>{errorMessage(feed.error)}</Text>
          <Button label={en.common.retry} variant="secondary" onPress={() => void feed.refetch()} />
        </View>
      ) : null}
      {items.length === 0 && !feed.isLoading ? (
        <View style={styles.emptyBox}>
          <Ionicons name="search-outline" size={28} color={Colors.light.textMuted} />
          <Text style={styles.emptyText}>{en.jobs.empty}</Text>
        </View>
      ) : null}

      <View style={styles.list}>
        {feed.isLoading ? (
          <>
            <Skeleton width="100%" height={320} radius={Radius.lg} />
            <Skeleton width="100%" height={320} radius={Radius.lg} />
            <Skeleton width="100%" height={240} radius={Radius.lg} />
          </>
        ) : null}
        {items.map((job, index) => {
          const tile = tileFor(job.category.name, index);
          return (
            <View key={job.publicId} style={styles.item}>
              <OpportunityCard
                variant={index < 2 ? 'nearby' : 'compact'}
                title={job.title}
                host={job.employer.orgName}
                location={`${job.area.name}, ${job.city}`}
                time={`${job.startsOn} · ${job.dayStartTime}–${job.dayEndTime}`}
                payAmount={Math.round(job.payAmountPaise / 100)}
                paySuffix={paySuffixFor(job.payType)}
                seatsTaken={index < 2 ? job.hiredCount : undefined}
                seatsTotal={index < 2 ? job.headcountRequired : undefined}
                skills={job.skills.map((s) => s.name)}
                categoryIcon={tile.icon}
                categoryTone={tile.tone}
                photoSource={photoSourceForCategory(job.category.name) ?? undefined}
                distanceKm={job.distanceKm}
                hostRating={
                  job.employer.ratingsCount > 0 ? job.employer.avgRatingMilli / 1000 : null
                }
                hostVerified={job.employer.kycBadge}
                onPress={() => selectFromCard(job.publicId)}
              />
              <JobFacts job={job} />
            </View>
          );
        })}
      </View>

      {/* Tab screen — Back must go to the owning tab home, never router.back()
          (which can pop to nothing / duplicate instances in tab context). */}
      <Button label={en.common.back} variant="secondary" onPress={() => router.navigate('/worker')} />
    </>
  );

  const filtersSheet = (
    <Sheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
      <Text style={styles.sheetLabel}>{en.common.sort}</Text>
      <View style={styles.sheetRow}>
        <Chip
          label={en.jobs.sortDate}
          selected={sort === 'DATE_DESC'}
          onPress={() => {
            setSort('DATE_DESC');
            setFiltersOpen(false);
          }}
        />
        <Chip
          label={en.jobs.sortPay}
          selected={sort === 'PAY_DESC'}
          onPress={() => {
            setSort('PAY_DESC');
            setFiltersOpen(false);
          }}
        />
      </View>
      <Text style={styles.sheetLabel}>Category</Text>
      <View style={styles.sheetRow}>
        <Chip label="All" selected={category == null} onPress={() => pickCategory(null)} />
        {chipCategories.map((name) => (
          <Chip
            key={name}
            label={name}
            selected={category === name}
            onPress={() => pickCategory(category === name ? null : name)}
          />
        ))}
      </View>
    </Sheet>
  );

  const selectedJob = selectedId ? (items.find((j) => j.publicId === selectedId) ?? null) : null;

  // One map-first path for every platform: the web build renders the same
  // Google Maps stage through OpportunityMapView.web.tsx (the JS API), so the
  // list-only fallback is gone — markers, sheet and camera behave identically.

  return (
    <Screen
      title={en.jobs.title}
      tab="explore"
      /* §w-feed topbar: title left, action right — a zero-width left slot
         keeps Screen from reserving its 44dp avatar placeholder here */
      headerLeft={<View />}
      headerSub={sub != null ? <Text style={styles.topSub}>{sub}</Text> : undefined}
      headerRight={<FiltersButton onPress={() => setFiltersOpen(true)} />}
      fullBleed
    >
      <View style={styles.stage} onLayout={(e) => setStage(e.nativeEvent.layout)}>
        <OpportunityMapView
          ref={mapRef}
          markers={markers}
          selectedId={selectedId}
          initialCamera={DEFAULT_CAMERA}
          viewport={stage.width > 0 ? stage : { width: 360, height: 640 }}
          locationGranted={locationGranted}
          onMarkerPress={selectFromMap}
          onMapPress={() => setSelectedId(null)}
          onUserLocationChange={(coordinate) => {
            userPoint.current = { lat: coordinate.latitude, lng: coordinate.longitude };
          }}
        />

        {/* recenter FAB — sits above the collapsed sheet, tucked under the
            expanded one so it never crowds the map or the list */}
        <Pressable
          onPress={() => void recenter()}
          accessibilityRole="button"
          accessibilityLabel="Recenter on my location"
          style={({ pressed }) => [
            styles.fab,
            { bottom: (stage.height > 0 ? offsets.collapsed : COLLAPSED_SHEET_H) + 14 },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="locate" size={22} color={Colors.light.onPrimary} />
        </Pressable>

        {stage.height > 0 ? (
          <Animated.View
            style={[styles.sheet, { height: stage.height, transform: [{ translateY }] }]}
          >
            {/* floating location indicator — rides the sheet edge while dragging */}
            <View style={styles.locationChip} pointerEvents="none">
              <Ionicons
                name={locationGranted ? 'locate' : 'location-outline'}
                size={13}
                color={Colors.light.primary}
              />
              <Text numberOfLines={1} style={styles.locationChipText}>
                {selectedJob
                  ? `${selectedJob.area.name}, ${selectedJob.city}`
                  : locationGranted
                    ? en.jobs.currentLocation
                    : en.jobs.locationOff}
              </Text>
            </View>

            {/* drag zone: tap = search, vertical drag = resize */}
            <View style={styles.sheetHeader} {...pan.panHandlers}>
              <View style={styles.grip} />
              <SearchBar value={q} onChangeText={setQ} placeholder={en.jobs.searchPrompt} />
              <Pressable
                onPress={() =>
                  snapTo(snap === 'collapsed' ? 'half' : snap === 'half' ? 'expanded' : 'collapsed')
                }
                accessibilityRole="button"
                accessibilityLabel="Resize panel"
                style={({ pressed }) => pressed && styles.pressed}
              >
                <View style={styles.previewRow}>
                  <Text style={styles.previewText}>
                    {feed.isLoading ? '…' : en.jobs.nearbyCount(items.length)}
                    {city != null && items.length > 0 ? ` · ${city}` : ''}
                  </Text>
                  <Ionicons
                    name={snap === 'expanded' ? 'chevron-down' : 'chevron-up'}
                    size={16}
                    color={Colors.light.textMuted}
                  />
                </View>
              </Pressable>
            </View>

            {selectedJob ? (
              <SelectedCard
                job={selectedJob}
                onClose={() => setSelectedId(null)}
                onViewDetail={() => openDetail(selectedJob.publicId)}
              />
            ) : null}

            <ScrollView
              style={styles.sheetScroll}
              contentContainerStyle={styles.sheetScrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {listBody}
            </ScrollView>
          </Animated.View>
        ) : null}

        {filtersSheet}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topSub: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingRight: Spacing.three,
  },
  filtersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: Radius.btn,
    borderWidth: 1.5,
    backgroundColor: Colors.light.card,
    borderColor: Colors.light.border,
  },
  filtersBtnText: {
    fontSize: 14,
    lineHeight: 18,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primary,
  },
  pressed: {
    opacity: 0.7,
  },
  list: {
    gap: 14, // prototype .opp margin-bottom
  },
  item: {
    gap: Spacing.two,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    flexShrink: 1,
  },
  factText: {
    ...TypeScale.caption,
    flex: 1,
  },
  sheetLabel: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: Spacing.one,
  },
  sheetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  errorRow: {
    gap: Spacing.two,
  },
  errorText: {
    ...TypeScale.bodySm,
    color: Colors.light.danger,
  },
  emptyBox: {
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.line,
    borderRadius: Radius.lg,
    padding: Spacing.four,
  },
  emptyText: {
    ...TypeScale.bodySm,
    color: Colors.light.textMuted,
    textAlign: 'center',
    fontFamily: Fonts.bodySemi,
  },
  // ---- map-first stage ----
  stage: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: 14,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primary,
    ...Elevation.lift,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.light.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    shadowColor: Colors.light.textMuted,
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  locationChip: {
    position: 'absolute',
    top: -36,
    left: Spacing.three,
    maxWidth: '72%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.line,
    borderRadius: Radius.pill,
    paddingVertical: 6,
    paddingHorizontal: 12,
    ...Elevation.card,
  },
  locationChipText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
    flexShrink: 1,
  },
  sheetHeader: {
    paddingTop: 8,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.one,
    gap: Spacing.one,
  },
  grip: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.line,
    marginBottom: 4,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 26,
  },
  previewText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  selectedCard: {
    marginHorizontal: Spacing.three,
    marginTop: Spacing.one,
    marginBottom: Spacing.two,
    padding: Spacing.two,
    gap: 4,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.line,
    borderRadius: Radius.lg,
  },
  selectedTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedTitle: {
    fontFamily: Fonts.bodyExtra,
    fontSize: 15,
    color: Colors.light.text,
  },
  selectedMeta: {
    ...TypeScale.caption,
    color: Colors.light.textMuted,
  },
  sheetScroll: {
    flex: 1,
  },
  sheetScrollContent: {
    padding: Spacing.three,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
});
