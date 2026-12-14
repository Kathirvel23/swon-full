import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { JobCard } from '@/api/jobs';
import { Button } from '@/components/screen';
import { Chip } from '@/components/ui';
import { Colors, Elevation, Fonts, Radius, Spacing } from '@/constants/theme';

/**
 * Explore filtering — one module owns the whole surface: the work-type chooser
 * shown on first open, the detailed filter sheet, and the removable pill row.
 *
 * Every filter here is backed by real job data (no decorative switches). The
 * feed is still a single page (cursors are not surfaced yet), so filtering is
 * client-side: instant, and never a second network round-trip per tap.
 */

// ---------------------------------------------------------------- vocabulary

export type WorkKind = 'DAILY' | 'CONTRACT' | 'PART_TIME';
export type WorkChoice = WorkKind | 'ALL';
export type SortKey = 'SOONEST' | 'NEAREST' | 'PAY' | 'MATCH';
export type WhenKey = 'ANY' | 'TODAY' | 'TOMORROW' | 'WEEKEND' | 'WEEK';
export type ShiftKey = 'ANY' | 'MORNING' | 'AFTERNOON' | 'NIGHT';
export type DurationKey = 'ANY' | 'ONE' | 'SHORT' | 'LONG';
export type ExpKey = 'ANY' | 'NONE' | 'ONE_PLUS';

const WORK_TYPE_KEY = 'swon.explore.worktype.v1';

export const WORK_KINDS: {
  key: WorkChoice;
  title: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: 'DAILY',
    title: 'Full time · daily',
    hint: 'A full day or a few, paid per day',
    icon: 'sunny-outline',
  },
  {
    key: 'CONTRACT',
    title: 'Full time · contract',
    hint: 'A week or longer, fixed hours',
    icon: 'calendar-outline',
  },
  {
    key: 'PART_TIME',
    title: 'Part time',
    hint: 'A few hours a day, whenever you are free',
    icon: 'time-outline',
  },
];

const workTypeTitle = (k: WorkChoice) =>
  k === 'ALL' ? 'Any work' : (WORK_KINDS.find((w) => w.key === k)?.title ?? 'Any work');

// ------------------------------------------------------------------ helpers

const hourOf = (time: string) => Number(time.split(':')[0] ?? 0);

const shiftHours = (job: JobCard) => {
  const start = hourOf(job.dayStartTime);
  const end = hourOf(job.dayEndTime);
  return end > start ? end - start : 24 - start + end;
};

const daysOf = (job: JobCard) => {
  const start = Date.parse(`${job.startsOn}T00:00:00`);
  const end = Date.parse(`${job.endsOn}T00:00:00`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  return Math.max(1, Math.round((end - start) / 86_400_000) + 1);
};

/** Day-equivalent pay, so hourly and daily work compare on one axis. */
const dayPay = (job: JobCard) =>
  job.payType === 'HOUR' ? job.payAmountPaise * Math.max(1, shiftHours(job)) : job.payAmountPaise;

/**
 * Derived engagement shape. There is no work_type column on jobs yet, so this
 * reads the signals employers do give: pay unit, shift length and run length.
 *   a few hours (hourly, or a shift of 4h or less) -> part time
 *   a week or longer at one place                  -> contract
 *   anything else (a day or a few)                 -> daily wage
 */
export function workKindOf(job: JobCard): WorkKind {
  if (job.payType === 'HOUR' && shiftHours(job) <= 5) return 'PART_TIME';
  if (shiftHours(job) <= 4) return 'PART_TIME';
  if (daysOf(job) >= 7) return 'CONTRACT';
  return 'DAILY';
}

const localDate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
};

const inWhen = (job: JobCard, when: WhenKey) => {
  if (when === 'ANY') return true;
  const starts = job.startsOn;
  const ends = job.endsOn;
  const today = localDate(0);
  const covers = (day: string) => starts <= day && ends >= day;
  if (when === 'TODAY') return covers(today);
  if (when === 'TOMORROW') return covers(localDate(1));
  if (when === 'WEEK') return starts >= today && starts <= localDate(7);
  // weekend = the coming Saturday + Sunday
  const now = new Date();
  const toSat = (6 - now.getDay() + 7) % 7;
  const sat = localDate(toSat === 0 ? 7 : toSat);
  const sun = localDate((toSat === 0 ? 7 : toSat) + 1);
  return covers(sat) || covers(sun);
};

const inShift = (job: JobCard, shift: ShiftKey) => {
  if (shift === 'ANY') return true;
  const start = hourOf(job.dayStartTime);
  if (shift === 'MORNING') return start < 12;
  if (shift === 'AFTERNOON') return start >= 12 && start < 18;
  return start >= 18 || start < 5;
};

const inDuration = (job: JobCard, duration: DurationKey) => {
  if (duration === 'ANY') return true;
  const days = daysOf(job);
  if (duration === 'ONE') return days === 1;
  if (duration === 'SHORT') return days >= 2 && days <= 7;
  return days >= 8;
};

const inExp = (job: JobCard, exp: ExpKey) => {
  if (exp === 'ANY') return true;
  const years = job.minExperienceYears ?? 0;
  return exp === 'NONE' ? years === 0 : years >= 1;
};

const matchScore = (job: JobCard) => {
  const b = job.viewerBadges;
  if (!b) return 0;
  return (b.matchesSkills ? 2 : 0) + (b.kycOk ? 1 : 0) + (b.experienceOk ? 1 : 0);
};

// --------------------------------------------------------------------- hook

export interface ExploreFilters {
  workKind: WorkChoice;
  setWorkKind: (k: WorkChoice) => void;
  sort: SortKey;
  setSort: (s: SortKey) => void;
  when: WhenKey;
  setWhen: (w: WhenKey) => void;
  category: string | null;
  setCategory: (c: string | null) => void;
  payMin: number | null;
  setPayMin: (p: number | null) => void;
  maxKm: number | null;
  setMaxKm: (km: number | null) => void;
  shift: ShiftKey;
  setShift: (s: ShiftKey) => void;
  duration: DurationKey;
  setDuration: (d: DurationKey) => void;
  exp: ExpKey;
  setExp: (e: ExpKey) => void;
  bigCrew: boolean;
  setBigCrew: (v: boolean) => void;
  matchOnly: boolean;
  setMatchOnly: (v: boolean) => void;
  /** work-type chooser visibility (first open + reopen from the sheet) */
  chooserOpen: boolean;
  openChooser: () => void;
  closeChooser: () => void;
  /** filters currently narrowing the list (sort excluded) */
  activeCount: number;
  clearAll: () => void;
  items: JobCard[];
  /** counts per work kind, for the live badges on the chooser cards */
  counts: Record<WorkChoice, number>;
}

export function useExploreFilters(jobs: JobCard[], initialCategory?: string | null): ExploreFilters {
  const [workKind, setWorkKindState] = useState<WorkChoice>('ALL');
  const [sort, setSort] = useState<SortKey>('SOONEST');
  const [when, setWhen] = useState<WhenKey>('ANY');
  // Seeded from the URL (?category=…) so a home category tile lands on a
  // filtered list instead of the unfiltered feed.
  const [category, setCategory] = useState<string | null>(initialCategory ?? null);
  const [prevCategory, setPrevCategory] = useState<string | null>(initialCategory ?? null);
  const [payMin, setPayMin] = useState<number | null>(null);
  const [maxKm, setMaxKm] = useState<number | null>(null);
  const [shift, setShift] = useState<ShiftKey>('ANY');
  const [duration, setDuration] = useState<DurationKey>('ANY');
  const [exp, setExp] = useState<ExpKey>('ANY');
  const [bigCrew, setBigCrew] = useState(false);
  const [matchOnly, setMatchOnly] = useState(false);
  const [chooserOpen, setChooserOpen] = useState(false);

  // Param→state sync: re-pushing a different ?category= onto an already-mounted
  // Explore must change the live filter (same derived-state pattern the q
  // search uses — conditional on the previous param, so no loop).
  const incomingCategory = initialCategory ?? null;
  if (incomingCategory !== prevCategory) {
    setPrevCategory(incomingCategory);
    setCategory(incomingCategory);
  }

  // Ask once per device; a stored answer (including "any work") means never again.
  useEffect(() => {
    let alive = true;
    void (async () => {
      let saved: string | null = null;
      try {
        saved = await SecureStore.getItemAsync(WORK_TYPE_KEY);
      } catch {
        saved = null;
      }
      if (!alive) return;
      if (saved === 'DAILY' || saved === 'CONTRACT' || saved === 'PART_TIME' || saved === 'ALL') {
        setWorkKindState(saved);
      }
      // The chooser asks on EVERY Explore open, not once per device: the saved
      // answer stays applied (pre-selected below), but hiding the chooser after
      // the first pick made it look broken on the owner's phone.
      setChooserOpen(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const openChooser = useCallback(() => setChooserOpen(true), []);
  const closeChooser = useCallback(() => setChooserOpen(false), []);

  const setWorkKind = useCallback((k: WorkChoice) => {
    setWorkKindState(k);
    setChooserOpen(false);
    // persist even 'ALL', so skipping is remembered too
    void SecureStore.setItemAsync(WORK_TYPE_KEY, k).catch(() => undefined);
  }, []);

  const clearAll = useCallback(() => {
    setWorkKind('ALL');
    setWhen('ANY');
    setCategory(null);
    setPayMin(null);
    setMaxKm(null);
    setShift('ANY');
    setDuration('ANY');
    setExp('ANY');
    setBigCrew(false);
    setMatchOnly(false);
    setSort('SOONEST');
  }, [setWorkKind]);

  const counts = useMemo(() => {
    const base: Record<WorkChoice, number> = { DAILY: 0, CONTRACT: 0, PART_TIME: 0, ALL: jobs.length };
    for (const job of jobs) base[workKindOf(job)] += 1;
    return base;
  }, [jobs]);

  const items = useMemo(() => {
    let rows = jobs;
    if (workKind !== 'ALL') rows = rows.filter((j) => workKindOf(j) === workKind);
    if (category != null) rows = rows.filter((j) => j.category.name === category);
    if (when !== 'ANY') rows = rows.filter((j) => inWhen(j, when));
    if (payMin != null) rows = rows.filter((j) => dayPay(j) >= payMin);
    if (maxKm != null) rows = rows.filter((j) => j.distanceKm != null && j.distanceKm <= maxKm);
    if (shift !== 'ANY') rows = rows.filter((j) => inShift(j, shift));
    if (duration !== 'ANY') rows = rows.filter((j) => inDuration(j, duration));
    if (exp !== 'ANY') rows = rows.filter((j) => inExp(j, exp));
    if (bigCrew) rows = rows.filter((j) => j.headcountRequired >= 5);
    if (matchOnly) rows = rows.filter((j) => matchScore(j) > 0);

    const sorted = [...rows];
    if (sort === 'SOONEST') sorted.sort((a, b) => a.startsOn.localeCompare(b.startsOn));
    else if (sort === 'PAY') sorted.sort((a, b) => dayPay(b) - dayPay(a));
    else if (sort === 'NEAREST')
      sorted.sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
    else
      sorted.sort((a, b) => matchScore(b) - matchScore(a) || a.startsOn.localeCompare(b.startsOn));
    return sorted;
  }, [
    jobs,
    workKind,
    category,
    when,
    payMin,
    maxKm,
    shift,
    duration,
    exp,
    bigCrew,
    matchOnly,
    sort,
  ]);

  const activeCount =
    (workKind !== 'ALL' ? 1 : 0) +
    (category != null ? 1 : 0) +
    (when !== 'ANY' ? 1 : 0) +
    (payMin != null ? 1 : 0) +
    (maxKm != null ? 1 : 0) +
    (shift !== 'ANY' ? 1 : 0) +
    (duration !== 'ANY' ? 1 : 0) +
    (exp !== 'ANY' ? 1 : 0) +
    (bigCrew ? 1 : 0) +
    (matchOnly ? 1 : 0);

  return {
    workKind,
    setWorkKind,
    sort,
    setSort,
    when,
    setWhen,
    category,
    setCategory,
    payMin,
    setPayMin,
    maxKm,
    setMaxKm,
    shift,
    setShift,
    duration,
    setDuration,
    exp,
    setExp,
    bigCrew,
    setBigCrew,
    matchOnly,
    setMatchOnly,
    chooserOpen,
    openChooser,
    closeChooser,
    activeCount,
    clearAll,
    items,
    counts,
  };
}

// ------------------------------------------------------------ chooser modal

export function WorkTypeChooser({
  visible,
  counts,
  current,
  onPick,
}: {
  visible: boolean;
  counts: Record<WorkChoice, number>;
  current: WorkChoice;
  onPick: (k: WorkChoice) => void;
}) {
  // the busiest bucket gets the highlight — a live signal, not a guess
  const busiest = (['DAILY', 'CONTRACT', 'PART_TIME'] as WorkKind[]).reduce((best, k) =>
    counts[k] > counts[best] ? k : best,
  'DAILY');

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => onPick('ALL')}>
      <View style={styles.backdrop}>
        <View style={styles.chooser}>
          <LinearGradient
            colors={['#16283F', '#0F1E3D', '#0A162D']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.chooserHero}
          >
            <View style={styles.chooserGlowA} />
            <View style={styles.chooserGlowB} />
            <View style={styles.chooserHeroIcon}>
              <Ionicons name="briefcase-outline" size={20} color="#75E6C1" />
            </View>
            <Text style={styles.chooserEyebrow}>STEP 1 OF 1 · TAKES 5 SECONDS</Text>
            <Text style={styles.chooserTitle}>What kind of work{'\n'}are you looking for?</Text>
            <Text style={styles.chooserSub}>Pick one. You can switch any time — nothing is locked.</Text>
          </LinearGradient>

          <View style={styles.chooserBody}>
            {WORK_KINDS.map((w) => {
              const picked = current === w.key;
              const hot = w.key === busiest && counts[w.key] > 0;
              return (
                <Pressable
                  key={w.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${w.title}. ${w.hint}. ${counts[w.key]} jobs`}
                  onPress={() => onPick(w.key)}
                  style={({ pressed }) => [
                    styles.chooserCard,
                    picked && styles.chooserCardActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={[styles.chooserCardIcon, picked && styles.chooserCardIconOn]}>
                    <Ionicons
                      name={w.icon}
                      size={19}
                      color={picked ? Colors.light.onPrimary : Colors.light.primaryDeep}
                    />
                  </View>
                  <View style={styles.chooserCardBody}>
                    <View style={styles.chooserCardTop}>
                      <Text style={styles.chooserCardTitle}>{w.title}</Text>
                      {hot ? (
                        <View style={styles.hotTag}>
                          <Text style={styles.hotTagText}>MOST WORK</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.chooserCardHint}>{w.hint}</Text>
                    <Text style={styles.chooserCardCount}>
                      {counts[w.key] > 0 ? `${counts[w.key]} open right now` : 'No openings yet'}
                    </Text>
                  </View>
                  {picked ? (
                    <Ionicons name="checkmark-circle" size={22} color={Colors.light.primaryDeep} />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={Colors.light.textMuted} />
                  )}
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => onPick('ALL')}
              style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.skipBtnText}>Show every kind of work</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ------------------------------------------------------------- filter sheet

const PAY_STEPS = [500, 700, 900, 1200];
const KM_STEPS = [2, 5, 10];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionRow}>{children}</View>
    </View>
  );
}

export function ExploreFilterSheet({
  visible,
  onClose,
  f,
  categories,
  resultCount,
}: {
  visible: boolean;
  onClose: () => void;
  f: ExploreFilters;
  categories: string[];
  resultCount: number;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetWrap}>
        <Pressable style={styles.sheetDismiss} onPress={onClose} accessibilityLabel="Close filters" />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>Filters</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <Ionicons name="close" size={22} color={Colors.light.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetContent}
            showsVerticalScrollIndicator={false}
          >
            <Section title="Work type">
              <Chip label="Any" selected={f.workKind === 'ALL'} onPress={() => f.setWorkKind('ALL')} />
              {WORK_KINDS.map((w) => (
                <Chip
                  key={w.key}
                  label={w.title}
                  selected={f.workKind === w.key}
                  onPress={() => f.setWorkKind(w.key)}
                />
              ))}
            </Section>

            <Section title="Sort by">
              {(
                [
                  ['SOONEST', 'Soonest'],
                  ['NEAREST', 'Nearest'],
                  ['PAY', 'Highest pay'],
                  ['MATCH', 'Best match'],
                ] as [SortKey, string][]
              ).map(([key, label]) => (
                <Chip
                  key={key}
                  label={label}
                  selected={f.sort === key}
                  onPress={() => f.setSort(key)}
                />
              ))}
            </Section>

            <Section title="When">
              {(
                [
                  ['ANY', 'Any day'],
                  ['TODAY', 'Today'],
                  ['TOMORROW', 'Tomorrow'],
                  ['WEEKEND', 'This weekend'],
                  ['WEEK', 'This week'],
                ] as [WhenKey, string][]
              ).map(([key, label]) => (
                <Chip
                  key={key}
                  label={label}
                  selected={f.when === key}
                  onPress={() => f.setWhen(key)}
                />
              ))}
            </Section>

            <Section title="Pay per day">
              <Chip label="Any" selected={f.payMin == null} onPress={() => f.setPayMin(null)} />
              {PAY_STEPS.map((step) => (
                <Chip
                  key={step}
                  label={`₹${step}+`}
                  selected={f.payMin === step * 100}
                  onPress={() => f.setPayMin(step * 100)}
                />
              ))}
            </Section>

            <Section title="Distance">
              <Chip label="Any" selected={f.maxKm == null} onPress={() => f.setMaxKm(null)} />
              {KM_STEPS.map((km) => (
                <Chip
                  key={km}
                  label={`within ${km} km`}
                  selected={f.maxKm === km}
                  onPress={() => f.setMaxKm(km)}
                />
              ))}
            </Section>

            <Section title="Shift">
              {(
                [
                  ['ANY', 'Any shift'],
                  ['MORNING', 'Morning'],
                  ['AFTERNOON', 'Afternoon'],
                  ['NIGHT', 'Night'],
                ] as [ShiftKey, string][]
              ).map(([key, label]) => (
                <Chip
                  key={key}
                  label={label}
                  selected={f.shift === key}
                  onPress={() => f.setShift(key)}
                />
              ))}
            </Section>

            <Section title="How long">
              {(
                [
                  ['ANY', 'Any length'],
                  ['ONE', '1 day'],
                  ['SHORT', '2-7 days'],
                  ['LONG', '8+ days'],
                ] as [DurationKey, string][]
              ).map(([key, label]) => (
                <Chip
                  key={key}
                  label={label}
                  selected={f.duration === key}
                  onPress={() => f.setDuration(key)}
                />
              ))}
            </Section>

            <Section title="Experience">
              {(
                [
                  ['ANY', 'Any'],
                  ['NONE', 'No experience needed'],
                  ['ONE_PLUS', '1+ year'],
                ] as [ExpKey, string][]
              ).map(([key, label]) => (
                <Chip
                  key={key}
                  label={label}
                  selected={f.exp === key}
                  onPress={() => f.setExp(key)}
                />
              ))}
            </Section>

            {categories.length > 0 ? (
              <Section title="Category">
                <Chip
                  label="All"
                  selected={f.category == null}
                  onPress={() => f.setCategory(null)}
                />
                {categories.map((name) => (
                  <Chip
                    key={name}
                    label={name}
                    selected={f.category === name}
                    onPress={() => f.setCategory(f.category === name ? null : name)}
                  />
                ))}
              </Section>
            ) : null}

            <Section title="Good to know">
              <Chip
                label="5+ people needed"
                selected={f.bigCrew}
                onPress={() => f.setBigCrew(!f.bigCrew)}
              />
              <Chip
                label="Matches my profile"
                selected={f.matchOnly}
                onPress={() => f.setMatchOnly(!f.matchOnly)}
              />
            </Section>
          </ScrollView>

          <View style={styles.sheetFooter}>
            <Pressable
              onPress={f.clearAll}
              style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.clearBtnText}>Clear</Text>
            </Pressable>
            <View style={styles.footerBtn}>
              <Button
                label={`Show ${resultCount} ${resultCount === 1 ? 'job' : 'jobs'}`}
                onPress={onClose}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------- pill row

export function ActiveFilterPills({
  f,
  onOpenFilters,
  inline = false,
}: {
  f: ExploreFilters;
  onOpenFilters: () => void;
  /** render in normal flow (under the search bar) instead of pinned over the map */
  inline?: boolean;
}) {
  const pills: { key: string; label: string; clear: () => void }[] = [];
  if (f.workKind !== 'ALL')
    pills.push({ key: 'wt', label: workTypeTitle(f.workKind), clear: () => f.setWorkKind('ALL') });
  if (f.category != null)
    pills.push({ key: 'cat', label: f.category, clear: () => f.setCategory(null) });
  if (f.when !== 'ANY')
    pills.push({
      key: 'when',
      label: { TODAY: 'Today', TOMORROW: 'Tomorrow', WEEKEND: 'Weekend', WEEK: 'This week', ANY: '' }[
        f.when
      ],
      clear: () => f.setWhen('ANY'),
    });
  if (f.payMin != null)
    pills.push({
      key: 'pay',
      label: `₹${Math.round(f.payMin / 100)}+/day`,
      clear: () => f.setPayMin(null),
    });
  if (f.maxKm != null)
    pills.push({ key: 'km', label: `< ${f.maxKm} km`, clear: () => f.setMaxKm(null) });
  if (f.shift !== 'ANY')
    pills.push({
      key: 'shift',
      label: { MORNING: 'Morning', AFTERNOON: 'Afternoon', NIGHT: 'Night', ANY: '' }[f.shift],
      clear: () => f.setShift('ANY'),
    });
  if (f.duration !== 'ANY')
    pills.push({
      key: 'dur',
      label: { ONE: '1 day', SHORT: '2-7 days', LONG: '8+ days', ANY: '' }[f.duration],
      clear: () => f.setDuration('ANY'),
    });
  if (f.exp !== 'ANY')
    pills.push({
      key: 'exp',
      label: f.exp === 'NONE' ? 'No experience' : '1+ year',
      clear: () => f.setExp('ANY'),
    });
  if (f.bigCrew) pills.push({ key: 'crew', label: '5+ needed', clear: () => f.setBigCrew(false) });
  if (f.matchOnly)
    pills.push({ key: 'match', label: 'Matches me', clear: () => f.setMatchOnly(false) });

  if (pills.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={inline ? styles.pillRowInline : styles.pillRow}
      contentContainerStyle={styles.pillRowContent}
      keyboardShouldPersistTaps="handled"
    >
      {pills.map((p) => (
        <Pressable
          key={p.key}
          onPress={p.clear}
          accessibilityRole="button"
          accessibilityLabel={`Remove filter ${p.label}`}
          style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
        >
          <Text style={styles.pillText} numberOfLines={1}>
            {p.label}
          </Text>
          <Ionicons name="close" size={13} color={Colors.light.primaryDeep} />
        </Pressable>
      ))}
      <Pressable
        onPress={onOpenFilters}
        style={({ pressed }) => [styles.pillGhost, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <Text style={styles.pillGhostText}>Edit</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },

  // chooser
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 32, 28, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  chooser: {
    backgroundColor: Colors.light.card,
    borderRadius: 26,
    overflow: 'hidden',
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    ...Elevation.sheet,
  },
  chooserHero: {
    paddingTop: 22,
    paddingHorizontal: 22,
    paddingBottom: 20,
    gap: 6,
    overflow: 'hidden',
  },
  chooserGlowA: {
    position: 'absolute',
    top: -70,
    right: -50,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(117, 230, 193, 0.16)',
  },
  chooserGlowB: {
    position: 'absolute',
    bottom: -90,
    left: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(54, 120, 255, 0.18)',
  },
  chooserHeroIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(117, 230, 193, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(117, 230, 193, 0.30)',
    marginBottom: 6,
  },
  chooserEyebrow: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: 'rgba(255, 255, 255, 0.52)',
  },
  chooserTitle: {
    fontFamily: Fonts.display,
    fontSize: 23,
    lineHeight: 29,
    color: '#FFFFFF',
  },
  chooserSub: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: 'rgba(255, 255, 255, 0.66)',
  },
  chooserBody: {
    padding: 16,
    paddingTop: 14,
    gap: 10,
  },
  chooserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderWidth: 1.25,
    borderColor: Colors.light.border,
    backgroundColor: '#FBFCFD',
  },
  chooserCardActive: {
    borderColor: Colors.light.primaryDeep,
    backgroundColor: '#F2F7FF',
  },
  chooserCardIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.primaryLight,
  },
  chooserCardIconOn: {
    backgroundColor: Colors.light.primaryDeep,
  },
  chooserCardBody: { flex: 1, minWidth: 0, gap: 2 },
  chooserCardTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chooserCardTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    color: Colors.light.text,
  },
  chooserCardHint: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.light.textMuted,
  },
  chooserCardCount: {
    marginTop: 2,
    fontFamily: Fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.1,
    color: Colors.light.primaryDeep,
  },
  hotTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.primaryDeep,
  },
  hotTagText: { fontFamily: Fonts.bodyBold, fontSize: 9, letterSpacing: 0.6, color: '#75E6C1' },
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 11,
    marginTop: 2,
  },
  skipBtnText: {
    fontFamily: Fonts.bodySemi,
    fontSize: 13,
    color: Colors.light.textMuted,
    textDecorationLine: 'underline',
  },

  // sheet
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheetDismiss: { flex: 1 },
  sheet: {
    maxHeight: '86%',
    backgroundColor: Colors.light.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: 8,
    ...Elevation.sheet,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.light.border,
    marginBottom: 8,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingBottom: 10,
  },
  sheetTitle: { fontFamily: Fonts.display, fontSize: 19, color: Colors.light.text },
  sheetScroll: { flexGrow: 0 },
  sheetContent: { paddingHorizontal: Spacing.four, paddingBottom: 12 },
  section: { paddingVertical: 10, gap: 8 },
  sectionTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: Colors.light.textMuted,
  },
  sectionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.four,
    paddingTop: 10,
    paddingBottom: Spacing.four,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  clearBtn: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: Radius.btn,
    borderWidth: 1.5,
    borderColor: Colors.light.borderStrong,
  },
  clearBtnText: { fontFamily: Fonts.bodyBold, fontSize: 14, color: Colors.light.textMuted },
  footerBtn: { flex: 1 },

  // pills
  pillRow: { position: 'absolute', left: 0, right: 0, top: 62, maxHeight: 38 },
  /** in-flow variant: the pills sit under the search bar and push content down */
  pillRowInline: { flexGrow: 0, maxHeight: 42, marginTop: 10 },
  pillRowContent: { paddingHorizontal: Spacing.three, gap: 8, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: 190,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.primaryLight,
    borderWidth: 1,
    borderColor: Colors.light.primary,
  },
  pillText: { fontFamily: Fonts.bodySemi, fontSize: 12, color: Colors.light.primaryDeep },
  pillGhost: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  pillGhostText: { fontFamily: Fonts.bodySemi, fontSize: 12, color: Colors.light.textMuted },
});
