import { photoSourceForCategory } from '@/constants/jobPhotos';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Keyboard,
  PanResponder,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { errorMessage } from '@/api/client';
import { jobsApi, type JobCard } from '@/api/jobs';
import { notificationsApi } from '@/api/kyc';
import { areaPointFor } from '@/constants/areaGeo';
import {
  ActiveFilterPills,
  ExploreFilterSheet,
  WorkTypeChooser,
  useExploreFilters,
} from '@/components/explore-filters';
import { AttentionBanner } from '@/components/marketplace';
import { EmptyState } from '@/components/patterns';
import {
  OpportunityMapView,
  type MapMarkerSpec,
  type OpportunityMapViewHandle,
} from '@/components/OpportunityMapView';
import { Skeleton } from '@/components/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/screen';
import { type AccentTone } from '@/components/ui';
import { Colors, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { TabBar } from '@/components/TabBar';
import { activeMessages as en, useT } from '@/i18n';
import { showAlert } from '@/lib/alert';
import { formatDayLabel, rupees } from '@/lib/format';
import {
  DEFAULT_CAMERA,
  deconflictPoint,
  nearestSnap,
  snapOffsets,
  toMapLatLng,
  type LatLng,
  type SheetSnap,
} from '@/lib/mapRegion';

const EXPLORE_LOGO = require('../../assets/assets/brand/swon-primary-logo.png');
const LOGO_ASPECT = 724 / 2172; // supplied primary logo is 2172 × 724

/**
 * Worker Explore — map-first discovery, rebuilt to the client-approved
 * reference: a navy brand field (approved logo, the real location, the bell
 * with its real unread state, "Explore Jobs"), a white search pill + filter
 * control overlapping the curved header, then the full interactive map with
 * navy job pins / mint cluster bubbles and an expandable bottom sheet holding
 * the category rail and job cards. A List toggle swaps the map for the same
 * list at full height.
 *
 * Everything functional is the SAME as before: same `jobsApi.feed` queries,
 * same `useExploreFilters` state (server does `q` only, filters run locally on
 * the loaded page), same permission/recenter path, same `/job/[publicId]`
 * detail route. Markers still plot the SERVICE-AREA centroid (§18: the API
 * never returns job coordinates to workers) — no point is invented.
 */

/** header block height that stays visible in the collapsed state */
const COLLAPSED_SHEET_H = 176; // the nav FAB rises ~26px into the sheet's bottom edge
/** px of vertical travel before a header drag claims the gesture */
const MIN_DRAG_PX = 6;

/** Category icon for the card placeholder and the category rail. */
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
  payType === 'HOUR' ? en.jobs.perHour : payType === 'DAY' ? en.jobs.perDay : en.jobs.perTotal;

type FactTone = 'muted' | 'success' | 'warning' | 'danger';

const FACT_COLORS: Record<FactTone, string> = {
  muted: Colors.light.textMuted,
  success: Colors.light.success,
  warning: Colors.light.warning,
  danger: Colors.light.danger,
};

/**
 * Distance, seats and pay live on the card, so this strip carries only what
 * the card cannot: eligibility badges + welfare.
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

/**
 * The redesigned job card: photo (or a category-marked placeholder), title,
 * employer with its REAL verification state, category badge, location, dates,
 * hours and the pay figure — the whole card opens the existing detail route.
 */
function ExploreJobCard({
  job,
  index,
  onPress,
}: {
  job: JobCard;
  index: number;
  onPress: () => void;
}) {
  const photo = photoSourceForCategory(job.category.name);
  const tile = tileFor(job.category.name, index);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${job.title}, ${job.employer.orgName}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cardTop}>
        {photo != null ? (
          <Image source={photo} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder]}>
            <Ionicons name={tile.icon} size={26} color={Colors.light.accentInk} />
          </View>
        )}
        <View style={styles.cardHead}>
          <Text numberOfLines={2} style={styles.cardTitle}>
            {job.title}
          </Text>
          <View style={styles.employerRow}>
            <Text numberOfLines={1} style={styles.employerName}>
              {job.employer.orgName}
            </Text>
            {job.employer.kycBadge ? (
              <Ionicons name="checkmark-circle" size={14} color={Colors.light.success} />
            ) : null}
          </View>
          <View style={styles.categoryBadge}>
            <Text numberOfLines={1} style={styles.categoryBadgeText}>
              {job.category.name}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.cardMeta}>
        <View style={styles.cardMetaRow}>
          <Ionicons name="location-outline" size={13} color={Colors.light.textMuted} />
          <Text numberOfLines={1} style={styles.cardMetaText}>
            {job.area.name}, {job.city}
            {job.distanceKm != null && job.distanceKm > 0
              ? ` · ${en.jobs.distanceKm(job.distanceKm)}`
              : ''}
          </Text>
        </View>
        <View style={styles.cardMetaRow}>
          <Ionicons name="calendar-outline" size={13} color={Colors.light.textMuted} />
          <Text numberOfLines={1} style={styles.cardMetaText}>
            {formatDayLabel(job.startsOn)} – {formatDayLabel(job.endsOn)} ·{' '}
            {en.jobs.dayCount(job.workDays.length)}
          </Text>
        </View>
        <View style={styles.cardMetaRow}>
          <Ionicons name="time-outline" size={13} color={Colors.light.textMuted} />
          <Text numberOfLines={1} style={styles.cardMetaText}>
            {job.dayStartTime} – {job.dayEndTime}
          </Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.payBox}>
          <Text style={styles.payValue}>{rupees(job.payAmountPaise)}</Text>
          <Text style={styles.paySuffix}>{paySuffixFor(job.payType)}</Text>
        </View>
        <View style={styles.cardGo}>
          <Ionicons name="chevron-forward" size={18} color={Colors.light.primary} />
        </View>
      </View>
    </Pressable>
  );
}

/**
 * Marker→sheet preview: title, employer, day/time, seats and the single action
 * into the existing detail/apply route.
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
  const seatsText = seatsLeft > 0 ? `${seatsLeft} ${en.jobs.slots}` : en.jobs.status.FILLED;
  return (
    <View style={styles.selectedCard}>
      <View style={styles.selectedTop}>
        <Text numberOfLines={1} style={styles.selectedEyebrow}>
          {en.jobs.selectedOnMap}
        </Text>
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close preview"
          style={({ pressed }) => [styles.selectedClose, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={15} color={Colors.light.textMuted} />
        </Pressable>
      </View>
      <Text numberOfLines={2} style={styles.selectedTitle}>
        {job.title}
      </Text>
      <View style={styles.selectedFact}>
        <Ionicons name="business-outline" size={13} color={Colors.light.textMuted} />
        <Text numberOfLines={1} style={styles.selectedMeta}>
          {job.employer.orgName}
        </Text>
      </View>
      <View style={styles.selectedFact}>
        <Ionicons name="calendar-outline" size={13} color={Colors.light.textMuted} />
        <Text numberOfLines={1} style={styles.selectedMeta}>
          {formatDayLabel(job.startsOn)} · {job.dayStartTime}–{job.dayEndTime}
        </Text>
      </View>
      <View style={styles.selectedFact}>
        <Ionicons name="people-outline" size={13} color={Colors.light.textMuted} />
        <Text numberOfLines={1} style={styles.selectedMeta}>
          {seatsText} · {job.area.name}, {job.city}
        </Text>
      </View>
      <View style={styles.selectedBottom}>
        <View style={styles.payBox}>
          <Text style={styles.payValue}>{rupees(job.payAmountPaise)}</Text>
          <Text style={styles.paySuffix}>{paySuffixFor(job.payType)}</Text>
        </View>
        <Pressable
          onPress={onViewDetail}
          accessibilityRole="button"
          accessibilityLabel={en.jobs.viewDetail}
          style={({ pressed }) => [styles.detailBtn, pressed && styles.pressed]}
        >
          <Text style={styles.detailBtnText}>{en.jobs.viewDetail}</Text>
          <Ionicons name="arrow-forward" size={15} color={Colors.light.onPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Compact Explore header (client reference, 2026-11-05): the approved logo on
 * the left, the bell with its real unread state on the right — no screen title,
 * no subtitle. It floats over the map, so the map keeps the whole canvas.
 */
function ExploreHeader({ unread, onPressBell }: { unread: boolean; onPressBell: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.headerWrap, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
      <View style={styles.headerBar}>
        <Image source={EXPLORE_LOGO} resizeMode="contain" style={styles.headerLogo} />
        <Pressable
          onPress={onPressBell}
          accessibilityRole="button"
          accessibilityLabel={unread ? 'Notifications, unread' : 'Notifications'}
          hitSlop={8}
          style={({ pressed }) => [styles.headerBell, pressed && styles.pressed]}
        >
          <Ionicons name="notifications-outline" size={19} color={Colors.light.primary} />
          {unread ? <View style={styles.headerDot} /> : null}
        </Pressable>
      </View>
    </View>
  );
}

export default function JobsFeedScreen() {
  useT();
  const router = useRouter();
  const { q: qParam, category: categoryParamRaw } = useLocalSearchParams<{
    q?: string;
    category?: string;
  }>();
  /** Home category tiles arrive as ?category=<name>; the tile's count must hold on arrival. */
  const categoryParam = typeof categoryParamRaw === 'string' ? categoryParamRaw : null;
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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** map is the default stage; List swaps it for the full-height list */
  const [view, setView] = useState<'map' | 'list'>('map');

  // Server does text search only; every filter below is applied client-side on
  // the loaded page (instant, no request per tap).
  const feed = useQuery({
    queryKey: ['jobs-feed', q],
    queryFn: () => jobsApi.feed({ q: q || undefined, limit: 50 }),
    retry: 1,
  });
  // unfiltered page — same cache key Home uses, so the category list costs no extra call
  const catalog = useQuery({
    queryKey: ['jobs-feed', '', 'DATE_DESC'],
    queryFn: () => jobsApi.feed({ sort: 'DATE_DESC' }),
    retry: 1,
  });
  // real notification state for the header bell (same endpoint the inbox uses)
  const unread = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationsApi.unreadCount,
    retry: 0,
    staleTime: 60_000,
  });

  const counts = new Map<string, number>();
  for (const job of catalog.data ?? []) {
    counts.set(job.category.name, (counts.get(job.category.name) ?? 0) + 1);
  }
  const chipCategories = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  const loaded = useMemo(() => feed.data ?? [], [feed.data]);
  const f = useExploreFilters(loaded, categoryParam);
  const items = f.items;

  /** the single highest-paying job in view — emphasised instead of "first two" */
  const bestPayId = useMemo(() => {
    let best: JobCard | null = null;
    for (const job of items) {
      if (best == null || job.payAmountPaise > best.payAmountPaise) best = job;
    }
    return best?.publicId ?? null;
  }, [items]);

  const city = loaded[0]?.city ?? null;

  // ---------------------------------------------------------------- markers
  // One pin per job at its service-area centroid (§18-coarse); jobs outside the
  // seeded launch areas stay list-only — never faked on the map. Three or more
  // jobs in one area collapse into a mint count bubble that opens the first of
  // them (the sheet preview then shows that job).
  const { markers, pointByJob, markerIdByJob } = useMemo(() => {
    const groups = new Map<string, JobCard[]>();
    for (const job of items) {
      if (!areaPointFor(job.area.publicId)) continue;
      const group = groups.get(job.area.publicId) ?? [];
      group.push(job);
      groups.set(job.area.publicId, group);
    }
    const specs: MapMarkerSpec[] = [];
    const points = new Map<string, LatLng>();
    const markerOf = new Map<string, string>();
    for (const [areaId, jobs] of groups) {
      const base = areaPointFor(areaId);
      if (!base) continue;
      if (jobs.length >= 3) {
        const head = jobs[0];
        specs.push({
          id: head.publicId,
          coordinate: toMapLatLng(base),
          status: head.status,
          seatsLeft: jobs.reduce(
            (sum, job) => sum + Math.max(job.headcountRequired - job.hiredCount, 0),
            0,
          ),
          clusterCount: jobs.length,
          label: `${jobs.length} jobs in ${head.area.name}, ${head.city}`,
        });
        for (const job of jobs) {
          points.set(job.publicId, base);
          markerOf.set(job.publicId, head.publicId);
        }
        continue;
      }
      jobs.forEach((job, index) => {
        const point = deconflictPoint(base, index, jobs.length);
        const seatsLeft = Math.max(job.headcountRequired - job.hiredCount, 0);
        points.set(job.publicId, point);
        markerOf.set(job.publicId, job.publicId);
        specs.push({
          id: job.publicId,
          coordinate: toMapLatLng(point),
          status: job.status,
          seatsLeft,
          label: `${job.title} — ${job.area.name}, ${job.city}, ${seatsLeft} ${en.jobs.slots}`,
          payLabel: rupees(job.payAmountPaise),
        });
      });
    }
    return { markers: specs, pointByJob: points, markerIdByJob: markerOf };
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
  // closures read it at gesture time.
  const [dragBase] = useState(() => ({ current: 0 }));

  const snapTo = useCallback(
    (target: SheetSnap) => {
      Animated.spring(translateY, {
        toValue: offsets[target],
        // soft settle, no overshoot past the snap point
        damping: 26,
        stiffness: 240,
        mass: 0.9,
        overshootClamping: true,
        restDisplacementThreshold: 0.5,
        restSpeedThreshold: 0.5,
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

  // vertical drags from the sheet header resize the sheet; taps and horizontal
  // swipes pass through — the list scrolls via its own ScrollView and the map
  // owns every touch outside the sheet footprint.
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
    (id: string): LatLng | null => pointByJob.get(id) ?? null,
    [pointByJob],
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

  // reframe whenever the result set itself changes (first load, search, chips)
  const markersSignature = markers.map((m) => m.id).join(',');
  useEffect(() => {
    if (!markersSignature || stage.height === 0) return;
    mapRef.current?.fitTo(markers.map((m) => m.coordinate), paddingFor('half'));
  }, [markersSignature, stage.height, markers, paddingFor]);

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

  const jobList = (
    <View style={styles.list}>
      {feed.isError ? (
        <AttentionBanner
          tone="coral"
          icon="cloud-offline"
          message={errorMessage(feed.error)}
          actionLabel={en.common.retry}
          onAction={() => void feed.refetch()}
        />
      ) : null}
      {items.length === 0 && !feed.isLoading ? (
        <View style={styles.emptyCard}>
          <EmptyState
            icon="search-outline"
            title={en.jobs.empty}
            actionLabel={f.activeCount > 0 ? `Show all ${loaded.length}` : undefined}
            onAction={f.activeCount > 0 ? f.clearAll : undefined}
          />
        </View>
      ) : null}

      {feed.isLoading ? (
        <>
          <Skeleton width="100%" height={196} radius={Radius.lg} />
          <Skeleton width="100%" height={196} radius={Radius.lg} />
          <Skeleton width="100%" height={160} radius={Radius.lg} />
        </>
      ) : null}

      {items.map((job, index) => (
        <View key={job.publicId} style={styles.item}>
          {job.publicId === bestPayId && items.length > 1 ? (
            <View style={styles.bestPay}>
              <Ionicons name="trending-up" size={12} color={Colors.light.accentInk} />
              <Text style={styles.bestPayText}>{en.jobs.highestPay}</Text>
            </View>
          ) : null}
          <ExploreJobCard job={job} index={index} onPress={() => openDetail(job.publicId)} />
          <JobFacts job={job} />
        </View>
      ))}
    </View>
  );

  /** Category shortcuts — real catalog names wired to the existing filter. */
  const categoryRail = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.railContent}
      style={styles.rail}
    >
      <Pressable
        onPress={() => f.setCategory(null)}
        accessibilityRole="button"
        accessibilityState={{ selected: f.category == null }}
        style={[styles.catCard, f.category == null && styles.catCardOn]}
      >
        <View style={[styles.catIcon, f.category == null && styles.catIconOn]}>
          <Ionicons
            name="grid"
            size={19}
            color={f.category == null ? Colors.light.primaryDeep : Colors.light.accentInk}
          />
        </View>
        <Text numberOfLines={2} style={[styles.catLabel, f.category == null && styles.catLabelOn]}>
          {en.jobs.allJobs}
        </Text>
      </Pressable>
      {chipCategories.map((name) => {
        const active = f.category === name;
        const tile = tileFor(name, 0);
        return (
          <Pressable
            key={name}
            onPress={() => f.setCategory(active ? null : name)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.catCard, active && styles.catCardOn]}
          >
            <View style={[styles.catIcon, active && styles.catIconOn]}>
              <Ionicons
                name={tile.icon}
                size={19}
                color={active ? Colors.light.primaryDeep : Colors.light.accentInk}
              />
            </View>
            <Text numberOfLines={2} style={[styles.catLabel, active && styles.catLabelOn]}>
              {name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  const selectedJob = selectedId ? (items.find((j) => j.publicId === selectedId) ?? null) : null;
  const shownMarkerId = selectedId ? (markerIdByJob.get(selectedId) ?? selectedId) : null;
  const jobsHeading =
    city != null && items.length > 0
      ? en.jobs.nearbyJobsIn(items.length, city)
      : en.jobs.nearbyCount(items.length);
  const filteredNote =
    items.length !== loaded.length ? en.jobs.filteredOf(items.length, loaded.length) : null;

  return (
    <View style={styles.root}>
      <Screen title={en.jobs.exploreTitle} fullBleed hideHeader>


      <View style={styles.stage} onLayout={(e) => setStage(e.nativeEvent.layout)}>
        {view === 'map' ? (
          <>
            <OpportunityMapView
              ref={mapRef}
              markers={markers}
              selectedId={shownMarkerId}
              initialCamera={DEFAULT_CAMERA}
              viewport={stage.width > 0 ? stage : { width: 360, height: 640 }}
              locationGranted={locationGranted}
              onMarkerPress={selectFromMap}
              onMapPress={() => setSelectedId(null)}
              onUserLocationChange={(coordinate) => {
                userPoint.current = { lat: coordinate.latitude, lng: coordinate.longitude };
              }}
            />

            {/* floating header + search over the map (states 1 & 2) */}
            <View style={styles.mapOverlay} pointerEvents="box-none">
              <ExploreHeader
                unread={(unread.data?.unread ?? 0) > 0}
                onPressBell={() => router.push('/inbox')}
              />

              {/* search + filter — floating, so the map keeps the whole canvas */}
              <View style={styles.controls}>
                <View style={styles.searchPill}>
                  <Ionicons name="search-outline" size={17} color={Colors.light.textMuted} />
                  <TextInput
                    value={q}
                    onChangeText={setQ}
                    placeholder={en.jobs.searchPlaceholder}
                    placeholderTextColor={Colors.light.textMuted}
                    style={styles.searchInput}
                    returnKeyType="search"
                    accessibilityLabel={en.jobs.searchPlaceholder}
                    underlineColorAndroid="transparent"
                  />
                  {q.length > 0 ? (
                    <Pressable
                      onPress={() => setQ('')}
                      accessibilityRole="button"
                      accessibilityLabel="Clear search"
                      hitSlop={8}
                    >
                      <Ionicons name="close-circle" size={17} color={Colors.light.textMuted} />
                    </Pressable>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => setFiltersOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={f.activeCount > 0 ? `Filters, ${f.activeCount} active` : 'Filters'}
                  hitSlop={8}
                  style={({ pressed }) => [styles.filterBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="options-outline" size={20} color={Colors.light.primary} />
                  {f.activeCount > 0 ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{f.activeCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>

              {/* applied filters — one quiet row that only exists when something is on */}
              <ActiveFilterPills f={f} onOpenFilters={() => setFiltersOpen(true)} inline />
            </View>

            {/* one recenter control, floating above the collapsed sheet. The old
                "current location" chip was a read-only label that looked like a
                button — removed so there is exactly one way to recenter. */}
            {snap === 'expanded' ? null : (
              <Pressable
                onPress={() => void recenter()}
                accessibilityRole="button"
                accessibilityLabel="Recenter on my location"
                hitSlop={6}
                style={({ pressed }) => [
                  styles.mapFab,
                  // offsets.collapsed is the sheet's translateY (≈ stage height),
                  // not its height — using it parked the button up in the
                  // search/filter row. Keep it just above the collapsed sheet.
                  { bottom: COLLAPSED_SHEET_H + 16 },
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="locate" size={22} color={Colors.light.primary} />
              </Pressable>
            )}

            {/* the sheet: collapsed → half → expanded */}

            {stage.height > 0 ? (
              <Animated.View
                style={[styles.sheet, { height: stage.height, transform: [{ translateY }] }]}
              >
                <View style={styles.sheetHeader} {...pan.panHandlers}>
                  <View style={styles.grip} />
                  <View style={styles.sheetTopRow}>
                    <Pressable
                      onPress={() =>
                        snapTo(
                          snap === 'collapsed'
                            ? 'half'
                            : snap === 'half'
                              ? 'expanded'
                              : 'collapsed',
                        )
                      }
                      accessibilityRole="button"
                      accessibilityLabel={en.jobs.resizePanel}
                      style={({ pressed }) => [styles.sheetHeadline, pressed && styles.pressed]}
                    >
                      <Text numberOfLines={1} style={styles.sheetTitle}>
                        {jobsHeading}
                      </Text>
                      <Ionicons
                        name={snap === 'expanded' ? 'chevron-down' : 'chevron-up'}
                        size={14}
                        color={Colors.light.textMuted}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        // collapsed → a clear "List" action that expands the sheet
                        if (snap === 'collapsed') {
                          snapTo('half');
                          return;
                        }
                        setView('list');
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={snap === 'collapsed' ? en.jobs.listView : en.jobs.listView}
                      style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
                    >
                      <Ionicons name="list" size={14} color={Colors.light.primary} />
                      <Text style={styles.toggleText}>{en.jobs.listView}</Text>
                    </Pressable>
                  </View>
                  {filteredNote != null ? (
                    <Text style={styles.sheetSub}>{filteredNote}</Text>
                  ) : null}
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
                  {snap !== 'collapsed' ? categoryRail : null}
                  {jobList}
                </ScrollView>
              </Animated.View>
            ) : null}
          </>
        ) : (
          <View style={styles.listStage}>
            <View style={styles.listHeader}>
              <View style={styles.listHeaderText}>
                <Text numberOfLines={1} style={styles.listTitle}>
                  {jobsHeading}
                </Text>
                <Text style={styles.listSub}>{filteredNote ?? en.jobs.listHint}</Text>
              </View>
              <Pressable
                onPress={() => setView('map')}
                accessibilityRole="button"
                accessibilityLabel={en.jobs.mapView}
                style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
              >
                <Ionicons name="map" size={14} color={Colors.light.primary} />
                <Text style={styles.toggleText}>{en.jobs.mapView}</Text>
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={styles.listScrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {categoryRail}
              {jobList}
            </ScrollView>
          </View>
        )}

        <ExploreFilterSheet
          visible={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          f={f}
          categories={chipCategories}
          resultCount={items.length}
        />
        <WorkTypeChooser
          visible={f.chooserOpen}
          counts={f.counts}
          current={f.workKind}
          onPick={f.setWorkKind}
        />
      </View>
      </Screen>
              <TabBar
                role="worker"
                active="explore"
                // The screen stays mounted, so re-ask the work-type question
                // every time Explore is opened from the bar.
                onTabPress={(key) => {
                  if (key === 'explore') f.openChooser();
                }}
              />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  pressed: { opacity: 0.75 },

  // ---- floating chrome over the map ----
  mapOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    gap: Spacing.mid,
    // no zIndex: tree order already puts this above the map and below the sheet
  },
  headerWrap: {
    paddingHorizontal: Spacing.three,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: Radius.lg,
    backgroundColor: Colors.light.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.border,
    ...Elevation.card,
  },
  headerLogo: {
    width: 92,
    height: Math.round(92 * LOGO_ASPECT),
  },
  headerBell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  headerDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.accent,
    borderWidth: 1.5,
    borderColor: Colors.light.surface,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  searchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    ...Elevation.lift,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: Fonts.body,
    color: Colors.light.text,
  },
  filterBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    ...Elevation.lift,
  },
  badge: {
    position: 'absolute',
    top: 5,
    right: 5,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accent,
  },
  badgeText: { fontSize: 10, fontFamily: Fonts.bodyExtra, color: Colors.light.primaryDeep },

  // ---- stage ----
  stage: { flex: 1 },
  listStage: { flex: 1, backgroundColor: Colors.light.background },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  listHeaderText: { flex: 1, minWidth: 0, gap: 1 },
  listTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.light.text,
  },
  listSub: {
    ...TypeScale.caption,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  listScrollContent: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
    gap: Spacing.two,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
  },
  toggleText: { fontFamily: Fonts.bodyBold, fontSize: 12, color: Colors.light.primary },

  // ---- map bits ----
  /** right-aligned strip that keeps the recenter control in the same column
      as the filter button (never floating over the sheet or each other) */
  mapControlRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.three,
  },
  /** single floating recenter control, bottom-right above the sheet */
  mapFab: {
    position: 'absolute',
    right: Spacing.three,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    ...Elevation.lift,
  },
  mapControl: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    ...Elevation.lift,
  },
  locationChip: {
    position: 'absolute',
    left: Spacing.three,
    maxWidth: '72%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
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

  // ---- sheet ----
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 4,
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    shadowColor: '#101828',
    shadowOpacity: 0.12,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: -8 },
    elevation: 8,
  },
  sheetHeader: {
    paddingTop: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    gap: 2,
  },
  grip: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.border,
    marginBottom: Spacing.mid,
  },
  sheetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  sheetHeadline: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sheetTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.light.text,
    flexShrink: 1,
  },
  sheetSub: {
    ...TypeScale.caption,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  sheetScroll: { flex: 1 },
  sheetScrollContent: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.one,
    // clears the floating nav action so the last card is never half-hidden
    paddingBottom: Spacing.six + 28,
    gap: Spacing.two,
  },

  // ---- category rail ----
  rail: { marginHorizontal: -Spacing.three, marginBottom: Spacing.two },
  railContent: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  catCard: {
    width: 86,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  catCardOn: {
    backgroundColor: Colors.light.accentSoft,
    borderColor: Colors.light.accent,
  },
  catIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  catIconOn: { backgroundColor: 'rgba(255,255,255,0.72)' },
  catLabel: {
    fontFamily: Fonts.bodySemi,
    fontSize: 10.5,
    lineHeight: 13,
    textAlign: 'center',
    color: Colors.light.text,
  },
  catLabelOn: { color: Colors.light.primaryDeep, fontFamily: Fonts.bodyBold },

  // ---- job cards ----
  list: { gap: Spacing.two },
  item: { gap: Spacing.one },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.border,
    padding: Spacing.mid,
    gap: Spacing.two,
    ...Elevation.card,
  },
  cardTop: { flexDirection: 'row', gap: Spacing.mid },
  thumb: {
    width: 82,
    height: 82,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.backgroundSelected,
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },
  cardHead: { flex: 1, minWidth: 0, gap: 3 },
  cardTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
    color: Colors.light.text,
  },
  employerRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  employerName: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.light.textMuted,
    flexShrink: 1,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.accentTint,
    maxWidth: '100%',
  },
  categoryBadgeText: {
    fontFamily: Fonts.bodySemi,
    fontSize: 10.5,
    lineHeight: 15,
    color: Colors.light.accentInk,
  },
  cardMeta: { gap: 3 },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardMetaText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    flexShrink: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.line,
    paddingTop: Spacing.two,
  },
  payBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.light.accentTint,
  },
  payValue: {
    fontFamily: Fonts.display,
    fontSize: 16,
    lineHeight: 20,
    color: Colors.light.accentInk,
  },
  paySuffix: {
    fontFamily: Fonts.bodySemi,
    fontSize: 11,
    lineHeight: 15,
    color: Colors.light.accentInk,
  },
  cardGo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accentTint,
  },

  bestPay: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.accentTint,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
  },
  bestPayText: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.accentInk,
  },

  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, flexShrink: 1 },
  factText: { ...TypeScale.caption, flex: 1 },

  emptyCard: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.two,
    ...Elevation.card,
  },

  // ---- selected marker preview ----
  selectedCard: {
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.two,
    padding: Spacing.mid,
    gap: 3,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.accentSoft,
    borderRadius: Radius.lg,
    ...Elevation.card,
  },
  selectedTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedEyebrow: {
    fontFamily: Fonts.bodySemi,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: Colors.light.accentInk,
  },
  selectedClose: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.neutralSoft,
  },
  selectedTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
    lineHeight: 21,
    color: Colors.light.text,
    marginBottom: 2,
  },
  selectedFact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  selectedMeta: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    flexShrink: 1,
  },
  selectedBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: Radius.btn,
    backgroundColor: Colors.light.primary,
  },
  detailBtnText: {
    fontFamily: Fonts.bodySemi,
    fontSize: 13,
    color: Colors.light.onPrimary,
  },
});
