'use no memo'; // React Compiler is incompatible with react-hook-form v7 Controller (drops keystrokes in controlled inputs) — opt this file out.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useWatch, useForm, type Control as FormControl } from 'react-hook-form';
import { Animated, Easing, Pressable, StyleSheet, Text, TextInput, View, type DimensionValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { authApi } from '@/api/auth';
import { errorMessage } from '@/api/client';
import { ERROR_COPY } from '@/lib/errorCopy';
import { employerVerificationApi } from '@/api/employer';
import { jobsApi } from '@/api/jobs';
import { Sheet } from '@/components/feedback';
import { Enter } from '@/components/motion';
import { Button, Card, Screen } from '@/components/screen';
import { Chip } from '@/components/ui';
import { Dropdown, DateField } from '@/components/inputs';
import { AreaSearch } from '@/components/AreaSearch';
import { LocationPicker } from '@/components/LocationPicker';
import { Border, Colors, Control, Elevation, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';

/**
 * Wave 3 (H4): employer post-a-job form.
 * Presentation pass (Navy + Mint): the form is grouped into three white field
 * cards (what / where / when) so the long scroll reads in blocks instead of one
 * column of labels; control edges use `borderStrong` at 1.5dp and the focus
 * state recolours (never resizes) the border. RHF Controller, validation,
 * payload building and the draft/publish exits are untouched.
 */

type FormValues = {
  title: string;
  description: string;
  categoryId: string;
  areaId: string;
  addressLine: string;
  startsOn: string;
  endsOn: string;
  dayStartTime: string;
  dayEndTime: string;
  payType: 'HOUR' | 'DAY' | 'TOTAL';
  payAmount: string;
  headcount: string;
};

/** 30-minute choices for the session times — no free-text "HH:MM" typing. */
const TIME_OPTIONS = (() => {
  const out: { value: string; label: string }[] = [];
  for (let h = 5; h < 24; h += 1) {
    for (const m of ['00', '30']) {
      const v = `${String(h).padStart(2, '0')}:${m}`;
      out.push({ value: v, label: fmt12(v) });
    }
  }
  return out;
})();

/** One-tap landmarks — people here navigate by landmark, not by coordinates. */
const LANDMARKS = ['Near bus stand', 'Opposite school', 'Behind temple', 'On main road'];

/** "18:00" → "6:00 PM" */
function fmt12(hhmm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}`;
}

/** "2026-12-12" → "Sat 12 Dec" */
function fmtDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Common shifts a host can tap instead of setting two times by hand. */
const SHIFTS: { label: string; sub: string; from: string; to: string }[] = [
  { label: 'Full day', sub: '9–6', from: '09:00', to: '18:00' },
  { label: 'Morning', sub: '6–2', from: '06:00', to: '14:00' },
  { label: 'Afternoon', sub: '2–10', from: '14:00', to: '22:00' },
];

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  error?: string;
  multiline?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.light.textMuted}
        multiline={multiline}
        autoCapitalize="sentences"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          s.input,
          multiline === true && s.inputMultiline,
          focused && s.inputFocus,
          error != null && s.inputError,
        ]}
        accessibilityLabel={label}
      />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

/**
 * The nine things a complete post needs — one source of truth for the clarity
 * meter and the footer's "still missing" count. Advisory only: nothing here
 * blocks publishing.
 */
function clarityChecks(values: Partial<FormValues>, skillCount: number) {
  const v = values;
  return [
    { done: (v.title ?? '').trim().length >= 5, hint: 'Give the job a clear title' },
    { done: (v.description ?? '').trim().length >= 20, hint: 'Describe the work in a line or two' },
    { done: (v.categoryId ?? '') !== '', hint: 'Pick the closest category' },
    { done: (v.areaId ?? '') !== '', hint: 'Choose the area where the work happens' },
    { done: (v.addressLine ?? '').trim() !== '', hint: 'Add a street or landmark to find you' },
    {
      done:
        /^\d{4}-\d{2}-\d{2}$/.test(v.startsOn ?? '') && /^\d{4}-\d{2}-\d{2}$/.test(v.endsOn ?? ''),
      hint: 'Set the start and end dates',
    },
    { done: /^\d{2,6}$/.test(v.payAmount ?? ''), hint: 'Set the pay amount' },
    {
      done: /^\d{1,3}$/.test(v.headcount ?? '') && Number(v.headcount) >= 1,
      hint: 'Say how many workers you need',
    },
    { done: skillCount > 0, hint: 'Pick at least one skill' },
  ];
}

/** Numbered step header: turns the flat stack of white cards into a guided form. */
function StepHead({
  n,
  icon,
  title,
  sub,
  done,
}: {
  n: number;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  sub: string;
  done: boolean;
}) {
  return (
    <View style={s.stepHead}>
      <View style={[s.stepBadge, done && s.stepBadgeDone]}>
        {done ? (
          <Ionicons name="checkmark" size={15} color="#0B3B2E" />
        ) : (
          <Text style={s.stepBadgeText}>{String(n).padStart(2, '0')}</Text>
        )}
      </View>
      <View style={s.stepIcon}>
        <Ionicons name={icon} size={15} color={done ? Colors.light.accentInk : Colors.light.primaryDeep} />
      </View>
      <View style={s.stepCopy}>
        <Text style={s.stepTitle}>{title}</Text>
        <Text style={s.stepSub}>{sub}</Text>
      </View>
    </View>
  );
}

/**
 * Post clarity meter — advisory only.
 *
 * Every check reads a value the form already holds (or the skill chips beside
 * it): no extra request, no extra field, no validation rule, no change to the
 * submit handler. It never blocks anything: the publish and draft buttons below
 * work exactly as before.
 */
function PostQualityMeter({ control, skillCount }: { control: FormControl<FormValues>; skillCount: number }) {
  const values: Partial<FormValues> = useWatch({ control });

  const done = clarityChecks(values, skillCount).filter((c) => c.done).length;
  const total = 9;
  const pct = Math.round((done / total) * 100);
  const missing = clarityChecks(values, skillCount)
    .filter((c) => !c.done)
    .map((c) => c.hint)
    .slice(0, 2);

  // The bar fills rather than jumps — it is the one thing on this screen that
  // rewards a completed field.
  // Lint forbids reading a ref during render, so the value lives in state.
  const [anim] = useState(() => new Animated.Value(pct));
  useEffect(() => {
    Animated.timing(anim, {
      toValue: pct,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [anim, pct]);
  const fillWidth = anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

  return (
    <View style={s.meter}>
      <View style={s.meterHead}>
        <Text style={s.meterTitle}>Post clarity</Text>
        <View style={s.meterCountPill}>
          <Text style={s.meterCount}>{`${done} of ${total}`}</Text>
        </View>
      </View>
      <View
        style={s.meterTrack}
        accessibilityRole="progressbar"
        accessibilityLabel="Post clarity"
        accessibilityValue={{ min: 0, max: total, now: done }}
      >
        <Animated.View style={[s.meterFill, { width: fillWidth as unknown as DimensionValue }]} />
      </View>
      {missing.length === 0 ? (
        <Text style={s.meterDone}>Everything a worker needs is here.</Text>
      ) : (
        missing.map((hint) => (
          <View key={hint} style={s.meterHintRow}>
            <View style={s.meterDot} />
            <Text style={s.meterHint}>{hint}</Text>
          </View>
        ))
      )}
    </View>
  );
}

export default function PostJobScreen() {
  useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [welfareCodes, setWelfareCodes] = useState<string[]>([]);
  const [published, setPublished] = useState(false);
  /** Exact spot from the map picker — optional, but it is what makes worker
   *  navigation land on the gate instead of the middle of the area. */
  const [pin, setPin] = useState<{ latitude: number; longitude: number } | null>(null);
  /** Extra landmark phrases appended to the address (chips, tap to toggle). */
  const [landmarks, setLandmarks] = useState<string[]>([]);

  const catalog = useQuery({ queryKey: ['catalog'], queryFn: authApi.catalog, retry: 1 });
  const welfare = useQuery({ queryKey: ['welfare'], queryFn: jobsApi.welfareCatalog, retry: 1 });

  const { control, handleSubmit, formState: { errors }, setValue, setError } = useForm<FormValues>({
    defaultValues: {
      title: '',
      description: '',
      categoryId: '',
      areaId: '',
      addressLine: '',
      startsOn: '',
      endsOn: '',
      dayStartTime: '09:00',
      dayEndTime: '18:00',
      payType: 'DAY',
      payAmount: '',
      headcount: '1',
    },
  });

  const toggle = (list: string[], set: (v: string[]) => void, code: string) =>
    set(list.includes(code) ? list.filter((c) => c !== code) : [...list, code]);

  const run = async (values: FormValues, publishNow: boolean) => {
    // Date order is checked here, in the words a host actually uses, before any
    // request leaves the phone — the server's "endsOn must be on or after
    // startsOn" never reaches a screen.
    if (values.startsOn && values.endsOn && values.endsOn < values.startsOn) {
      setError('endsOn', { message: ERROR_COPY.dateOrder });
      return;
    }
    if (values.dayStartTime && values.dayEndTime && values.dayEndTime <= values.dayStartTime) {
      setError('dayEndTime', { message: ERROR_COPY.timeOrder });
      return;
    }
    setBusy(true);
    setServerError(null);
    try {
      const area = (catalog.data?.areas ?? []).find((a) => a.publicId === values.areaId);
      if (!area) {
        // Without the area the server would reject `city` two steps later with a
        // message about a field the form does not show.
        setError('areaId', { message: ERROR_COPY.area });
        return;
      }
      const created = await jobsApi.create({
        title: values.title.trim(),
        description: values.description.trim(),
        categoryId: values.categoryId,
        city: area?.city ?? '',
        areaId: values.areaId,
        // Landmark chips ride along in the same address string — one field,
        // no schema change, and the worker still reads it as a sentence.
        addressLine: [values.addressLine.trim(), ...landmarks].filter(Boolean).join(' · '),
        ...(pin ? { lat: pin.latitude, lng: pin.longitude } : {}),
        startsOn: values.startsOn.trim(),
        endsOn: values.endsOn.trim(),
        dayStartTime: values.dayStartTime.trim(),
        dayEndTime: values.dayEndTime.trim(),
        payType: values.payType,
        payAmountPaise: Math.round(Number(values.payAmount) * 100),
        headcountRequired: Math.max(1, Math.min(500, Number(values.headcount) || 1)),
        skillIds,
        welfare: welfareCodes.map((code) => ({ code })),
      });
      if (publishNow) {
        // Verify-to-hire gate: the draft is already saved, so an unverified hirer
        // lands on a clear next step instead of a raw 403.
        const verification = await employerVerificationApi.status().catch(() => null);
        if (verification && !verification.canHire) {
          await queryClient.invalidateQueries({ queryKey: ['jobs-mine'] });
          setGateOpen(true);
          return;
        }
        await jobsApi.publish(created.publicId);
      }
      await queryClient.invalidateQueries({ queryKey: ['jobs-mine'] });
      await queryClient.invalidateQueries({ queryKey: ['jobs-feed'] });
      if (publishNow) {
        // A job going live deserves one beat of confirmation before the list.
        setPublished(true);
        return;
      }
      router.back();
    } catch (e) {
      setServerError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  // Hold the success sheet for a beat, then drop back to the jobs list.
  useEffect(() => {
    if (!published) return undefined;
    const id = setTimeout(() => router.back(), 1150);
    return () => clearTimeout(id);
  }, [published, router]);

  const submit = (publishNow: boolean) => () =>
    void handleSubmit((values) => run(values, publishNow))();

  const categoryId = useWatch({ control, name: 'categoryId' });
  const addressLine = useWatch({ control, name: 'addressLine' });
  const areaIdW = useWatch({ control, name: 'areaId' });
  const payType = useWatch({ control, name: 'payType' });
  const categories = catalog.data?.categories ?? [];
  const areas = catalog.data?.areas ?? []; // V1: all areas selectable; city follows the pick
  const skills = catalog.data?.skills ?? [];
  const welfareItems = welfare.data ?? [];

  const startsOn = useWatch({ control, name: 'startsOn' });
  const endsOn = useWatch({ control, name: 'endsOn' });
  const startTime = useWatch({ control, name: 'dayStartTime' });
  const endTime = useWatch({ control, name: 'dayEndTime' });
  const headW = useWatch({ control, name: 'headcount' });
  const description = useWatch({ control, name: 'description' });

  const sessionDays = (() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn) || !/^\d{4}-\d{2}-\d{2}$/.test(endsOn)) return null;
    if (endsOn < startsOn) return null;
    return Math.round((Date.parse(endsOn) - Date.parse(startsOn)) / 86_400_000) + 1;
  })();
  const sessionHours = (() => {
    if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) return null;
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const mins = eh * 60 + em - (sh * 60 + sm);
    return mins > 0 ? mins / 60 : null;
  })();
  const totalHours =
    sessionDays != null && sessionHours != null
      ? Math.round(sessionDays * sessionHours * Math.max(1, Number(headW) || 1))
      : null;

  // One subscription drives the step ticks, the clarity banner and the footer
  // count, so they can never disagree with each other.
  const allValues: Partial<FormValues> = useWatch({ control });
  const step1Done =
    (allValues.title ?? '').trim().length >= 5 &&
    (allValues.description ?? '').trim().length >= 20 &&
    (allValues.categoryId ?? '') !== '';
  const step2Done = (allValues.areaId ?? '') !== '' && (allValues.addressLine ?? '').trim() !== '';
  const step3Done = sessionDays != null && sessionHours != null;
  const step4Done = /^\d{2,6}$/.test(allValues.payAmount ?? '') && Number(allValues.headcount) >= 1;
  const step5Done = skillIds.length > 0;
  const remaining = clarityChecks(allValues, skillIds.length).filter((c) => !c.done).length;

  // Live pay total: the number changes in front of the hirer as they type.
  const payAmountNum = Number(allValues.payAmount) || 0;
  const heads = Math.max(1, Number(allValues.headcount) || 1);
  const days = sessionDays ?? 1;
  const hours = sessionHours ?? 8;
  const payTotal =
    payType === 'TOTAL' ? payAmountNum : payType === 'DAY' ? payAmountNum * heads * days : payAmountNum * heads * hours;
  const payBreakdown =
    payType === 'TOTAL'
      ? `One payment for the whole job · ${heads} ${heads === 1 ? 'worker' : 'workers'}`
      : payType === 'DAY'
        ? `₹${payAmountNum} per worker per day × ${heads} × ${days} ${days === 1 ? 'day' : 'days'}`
        : `₹${payAmountNum} per worker per hour × ${heads} × ${hours} h × ${days} ${days === 1 ? 'day' : 'days'}`;

  // Categories people post most often, surfaced as one-tap chips so the long
  // dropdown is not the first thing a host has to open.
  const popularCategories = (() => {
    const roots = ['event', 'housekeep', 'load', 'paint', 'clean', 'secur', 'cater', 'warehouse'];
    const hits = categories.filter((c) => roots.some((r) => c.name.toLowerCase().includes(r)));
    return (hits.length >= 3 ? hits : categories).slice(0, 6);
  })();

  return (
    <Screen title={en.jobs.postJob}>
      {/* A failed catalog leaves every area/category picker empty with no
          explanation, so the form looks broken rather than unreachable. */}
      {catalog.isError ? (
        <View style={{ gap: 10, marginBottom: 12 }}>
          <Text style={{ color: '#0F1E3D', fontWeight: '600' }}>
            {errorMessage(catalog.error)}
          </Text>
          <Button label="Try again" variant="secondary" onPress={() => void catalog.refetch()} />
        </View>
      ) : null}
      <Text style={s.lede}>{en.jobs.f.descriptionHint}</Text>

      {/* Clarity banner sits first, so the bar is the first thing that moves. */}
      <Enter delay={0}>
        <PostQualityMeter control={control} skillCount={skillIds.length} />
      </Enter>

      {/* --- 01 what you are hiring for --- */}
      <Enter delay={45}>
        <View style={s.section}>
          <StepHead
            n={1}
            icon="briefcase-outline"
            title="What you need"
            sub="Title, a line about the work, and the closest category"
            done={step1Done}
          />
          <View style={s.card}>
        <Controller
          control={control}
          name="title"
          rules={{ required: en.jobs.f.title, minLength: { value: 5, message: 'Title needs at least 5 characters.' } }}
          render={({ field: { value, onChange } }) => (
            <Field
              label={en.jobs.f.title}
              value={value}
              onChangeText={onChange}
              placeholder={en.jobs.f.titleHint}
              error={errors.title?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="description"
          rules={{
            required: en.jobs.f.description,
            // Must match the server (packages/contracts: description min 20) —
            // a shorter one was accepted here and rejected on publish with the
            // opaque "Please check the description and try again."
            minLength: { value: 20, message: 'Describe the work in at least 20 characters — one short sentence is enough.' },
          }}
          render={({ field: { value, onChange } }) => (
            <Field
              label={en.jobs.f.description}
              value={value}
              onChangeText={onChange}
              placeholder={en.jobs.f.descriptionHint}
              error={errors.description?.message}
              multiline
            />
          )}
        />
        {/*
          The host could not tell what was wrong: the server rejects a short
          description and the sentence names the field but not the problem.
          This counter makes the 20-character rule visible while typing.
        */}
        <Text style={[s.descMeter, description.trim().length >= 20 && s.descMeterOk]}>
          {description.trim().length >= 20
            ? `${description.trim().length} characters — looks good`
            : `${20 - description.trim().length} more characters needed (20 minimum)`}
        </Text>
        <View style={s.popBlock}>
          <Text style={s.popLabel}>POPULAR</Text>
          <View style={s.popRow}>
            {popularCategories.map((c) => {
              const on = categoryId === c.publicId;
              return (
                <Pressable
                  key={c.publicId}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setValue('categoryId', c.publicId)}
                  style={({ pressed }) => [s.popChip, on && s.popChipOn, pressed && { opacity: 0.75 }]}
                >
                  {on ? <Ionicons name="checkmark-circle" size={13} color="#FFFFFF" /> : null}
                  <Text style={[s.popChipText, on && s.popChipTextOn]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Dropdown
          label={en.jobs.f.category}
          value={categoryId}
          options={categories.map((c) => ({ value: c.publicId, label: c.name }))}
          onChange={(v) => setValue('categoryId', v)}
          error={errors.categoryId ? en.jobs.f.category : undefined}
        />
          </View>
        </View>
      </Enter>

      {/* --- 02 where --- */}
      <Enter delay={90}>
        <View style={s.section}>
          <StepHead
            n={2}
            icon="location-outline"
            title="Where the work happens"
            sub="Workers see jobs in their own area first"
            done={step2Done}
          />
          <View style={s.card}>
        <Controller
          control={control}
          name="areaId"
          // No rule here meant an empty area passed the form and came back from
          // the server as a complaint about `city`, a field the host cannot see.
          rules={{ required: 'Choose the area where the work is.' }}
          render={({ field: { value, onChange } }) => (
            <AreaSearch
              label={en.jobs.f.area}
              value={value}
              areas={areas}
              onChange={(v) => onChange(v)}
              error={errors.areaId?.message}
              help={en.jobs.f.areaHint}
            />
          )}
        />
        <Controller
          control={control}
          name="addressLine"
          rules={{ required: en.jobs.f.address, minLength: { value: 3, message: 'Add a street or landmark — at least 3 characters.' } }}
          render={({ field: { value, onChange } }) => (
            <Field
              label={en.jobs.f.address}
              value={value}
              onChangeText={onChange}
              error={errors.addressLine?.message}
            />
          )}
        />
        {/* Exact spot: GPS or a dragged pin writes lat/lng onto the job, so the
            worker's "Open in Maps" lands on the building, not the area centre. */}
        <View style={s.landmarks}>
          <Text style={s.landmarkLabel}>Landmark — helps workers find the gate</Text>
          <View style={s.landmarkRow}>
            {LANDMARKS.map((l) => (
              <Chip
                key={l}
                label={l}
                size="sm"
                selected={landmarks.includes(l)}
                onPress={() =>
                  setLandmarks((cur) => (cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l]))
                }
              />
            ))}
          </View>
        </View>
        <LocationPicker
          label="Pin the exact spot"
          areas={areas}
          findQuery={[addressLine ?? '', areas.find((a) => a.publicId === areaIdW)?.city ?? '']
            .filter(Boolean)
            .join(', ')}
          onResolve={(r) => {
            setPin(r.point);
            const address = r.address.trim();
            if (address.length >= 3) setValue('addressLine', address, { shouldValidate: true });
            if (r.area) setValue('areaId', r.area.publicId, { shouldValidate: true });
          }}
        />
          </View>
        </View>
      </Enter>

      {/* --- 03 when: one session planner, not four loose fields --- */}
      <Enter delay={135}>
        <View style={s.section}>
          <StepHead
            n={3}
            icon="calendar-outline"
            title="When you need them"
            sub="Tap a shift, or set exact days and times"
            done={step3Done}
          />
          <View style={s.sessionCard}>
        <View style={s.sessionHead}>
          <View style={s.sessionIcon}>
            <Ionicons name="calendar-outline" size={18} color={Colors.light.primaryDeep} />
          </View>
          <View style={s.sessionHeadCopy}>
            <Text style={s.sessionTitle}>When do you need them?</Text>
            <Text style={s.sessionSummary}>
              {sessionDays != null && sessionHours != null
                ? `${fmtDay(startsOn)} → ${fmtDay(endsOn)} · ${fmt12(startTime)} – ${fmt12(endTime)}`
                : 'Tap a shift, or set exact days and times.'}
            </Text>
          </View>
          {sessionDays != null ? (
            <View style={s.sessionBadge}>
              <Text style={s.sessionBadgeText}>{sessionDays === 1 ? '1 DAY' : `${sessionDays} DAYS`}</Text>
            </View>
          ) : null}
        </View>

        <View style={s.shiftRow}>
          {SHIFTS.map((sh) => {
            const on = sh.from !== '' && startTime === sh.from && endTime === sh.to;
            return (
              <Pressable
                key={sh.label}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  if (sh.from === '') return;
                  setValue('dayStartTime', sh.from);
                  setValue('dayEndTime', sh.to);
                }}
                style={({ pressed }) => [s.shiftChip, on && s.shiftChipOn, pressed && { opacity: 0.75 }]}
              >
                {on ? <Ionicons name="checkmark-circle" size={13} color="#75E6C1" /> : null}
                <Text style={[s.shiftChipText, on && s.shiftChipTextOn]}>{sh.label}</Text>
                <Text style={[s.shiftChipSub, on && s.shiftChipSubOn]}>{sh.sub}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={s.twoCol}>
          <View style={s.col}>
            <Controller
              control={control}
              name="startsOn"
              rules={{ required: en.jobs.f.startDate, pattern: { value: /^\d{4}-\d{2}-\d{2}$/, message: 'Pick a start date' } }}
              render={({ field: { value, onChange } }) => (
                <DateField label="First day" value={value} onChange={onChange} error={errors.startsOn?.message} />
              )}
            />
          </View>
          <View style={s.col}>
            <Controller
              control={control}
              name="endsOn"
              rules={{ required: en.jobs.f.endDate, pattern: { value: /^\d{4}-\d{2}-\d{2}$/, message: 'Pick an end date' } }}
              render={({ field: { value, onChange } }) => (
                <DateField label="Last day" value={value} onChange={onChange} error={errors.endsOn?.message} />
              )}
            />
          </View>
        </View>

        <View style={s.twoCol}>
          <View style={s.col}>
            <Controller
              control={control}
              name="dayStartTime"
              rules={{ required: true, pattern: { value: /^\d{2}:\d{2}$/, message: 'Pick a start time' } }}
              render={({ field: { value, onChange } }) => (
                <Dropdown
                  label={en.jobs.f.startTime}
                  value={value}
                  options={TIME_OPTIONS}
                  onChange={onChange}
                  error={errors.dayStartTime?.message}
                />
              )}
            />
          </View>
          <View style={s.col}>
            <Controller
              control={control}
              name="dayEndTime"
              rules={{ required: true, pattern: { value: /^\d{2}:\d{2}$/, message: 'Pick an end time' } }}
              render={({ field: { value, onChange } }) => (
                <Dropdown
                  label={en.jobs.f.endTime}
                  value={value}
                  options={TIME_OPTIONS}
                  onChange={onChange}
                  error={errors.dayEndTime?.message}
                />
              )}
            />
          </View>
        </View>

        {totalHours != null ? (
          <View style={s.sessionFoot}>
            <Ionicons name="people-outline" size={14} color={Colors.light.primaryDeep} />
            <Text style={s.sessionFootText}>
              {`About ${totalHours} worker-hours in total (${sessionDays} ${sessionDays === 1 ? 'day' : 'days'} × ${sessionHours} h × ${Math.max(1, Number(headW) || 1)} ${Number(headW) === 1 ? 'person' : 'people'})`}
            </Text>
          </View>
        ) : null}
          </View>
        </View>
      </Enter>

      {/* --- 04 pay --- */}
      <Enter delay={180}>
        <View style={s.section}>
          <StepHead
            n={4}
            icon="cash-outline"
            title="Pay"
            sub="Set the rate — the total updates as you type"
            done={step4Done}
          />
          <Card title={en.jobs.f.payType}>
        <Dropdown
          label={en.jobs.f.payType}
          value={payType}
          options={[
            { value: 'HOUR', label: en.jobs.f.payH },
            { value: 'DAY', label: en.jobs.f.payD },
            { value: 'TOTAL', label: en.jobs.f.payT },
          ]}
          onChange={(v) => setValue('payType', v as FormValues['payType'])}
        />
        <View style={s.twoCol}>
          <View style={s.col}>
            <Controller
              control={control}
              name="payAmount"
              rules={{
                required: en.jobs.f.payAmount,
                pattern: { value: /^\d{2,6}$/, message: en.jobs.f.payAmount },
              }}
              render={({ field: { value, onChange } }) => (
                <Field label={`₹ — ${en.jobs.f.payAmount}`} value={value} onChangeText={onChange} placeholder="750" error={errors.payAmount?.message} />
              )}
            />
          </View>
          <View style={s.col}>
            <Controller
              control={control}
              name="headcount"
              rules={{ required: en.jobs.f.headcount, pattern: { value: /^\d{1,3}$/, message: en.jobs.f.headcount } }}
              render={({ field: { value, onChange } }) => (
                <Field label={en.jobs.f.headcount} value={value} onChangeText={onChange} placeholder="3" error={errors.headcount?.message} />
              )}
            />
          </View>
        </View>

        {/* The money answer a hirer actually wants: what the whole job costs. */}
        <View style={s.payHero}>
          <View style={s.payHeroCopy}>
            <Text style={s.payHeroLabel}>
              {payType === 'TOTAL' ? 'TOTAL PAY' : payType === 'DAY' ? 'TOTAL FOR ALL DAYS' : 'TOTAL FOR ALL HOURS'}
            </Text>
            {payAmountNum > 0 ? (
              <Text style={s.payHeroValue}>{`₹${payTotal.toLocaleString('en-IN')}`}</Text>
            ) : (
              <Text style={s.payHeroValueEmpty}>₹ —</Text>
            )}
            <Text style={s.payHeroMeta}>{payAmountNum > 0 ? payBreakdown : 'Enter a rate and the total appears here.'}</Text>
          </View>
          {payAmountNum > 0 ? (
            <View style={s.payHeroIcon}>
              <Ionicons name="wallet-outline" size={20} color="#75E6C1" />
            </View>
          ) : null}
        </View>
      </Card>
        </View>
      </Enter>

      {/* --- 05 good to have --- */}
      <Enter delay={225}>
        <View style={s.section}>
          <StepHead
            n={5}
            icon="ribbon-outline"
            title="Good to have"
            sub="Skills and benefits help the right people apply"
            done={step5Done}
          />
          <Card title={en.jobs.f.skills}>
        {skills.length > 0 ? (
          <View style={s.chipRow}>
            {skills.map((skill) => (
              <Chip
                key={skill.publicId}
                label={skill.name}
                selected={skillIds.includes(skill.publicId)}
                onPress={() => toggle(skillIds, setSkillIds, skill.publicId)}
              />
            ))}
          </View>
        ) : (
          <Text style={s.hint}>{en.common.loading}</Text>
        )}
      </Card>

      <Card title={en.jobs.f.welfare}>
        <Text style={s.hint}>{en.jobs.f.welfareHint}</Text>
        <View style={s.chipRow}>
          {welfareItems.map((w) => (
            <Chip
              key={w.code}
              label={w.label}
              selected={welfareCodes.includes(w.code)}
              onPress={() => toggle(welfareCodes, setWelfareCodes, w.code)}
            />
          ))}
        </View>
      </Card>
        </View>
      </Enter>

      {serverError ? (
        <View style={s.alert} accessibilityRole="alert">
          <Text style={s.alertText}>{serverError}</Text>
        </View>
      ) : null}

      <View style={s.footer}>
        {remaining === 0 ? (
          <Text style={s.footerNoteOk}>Everything a worker needs is here.</Text>
        ) : (
          <Text style={s.footerNote}>
            {`${remaining} ${remaining === 1 ? 'detail' : 'details'} still missing — you can post now and finish later`}
          </Text>
        )}
        <Button label={en.jobs.publish} variant="primary" size="lg" disabled={busy} loading={busy} onPress={submit(true)} />
        <View style={s.twoCol}>
          <View style={s.col}>
            <Button label={en.jobs.saveDraft} variant="secondary" disabled={busy} onPress={submit(false)} />
          </View>
          <View style={s.col}>
            <Button label={en.common.back} variant="ghost" onPress={() => router.back()} />
          </View>
        </View>
      </View>

      <Sheet visible={gateOpen} onClose={() => setGateOpen(false)} title="Verify to hire">
        <Text style={s.gateText}>
          Your job is saved as a draft. Before it can go live, we need both checks on your business —
          KYC and MSME (Udyam). They are reviewed by our team, usually within 24 hours.
        </Text>
        <Button
          label="Go to verification"
          variant="primary"
          size="lg"
          onPress={() => {
            setGateOpen(false);
            router.push('/employer/verify');
          }}
        />
        <Button label="Not now" variant="ghost" onPress={() => setGateOpen(false)} />
      </Sheet>

      <Sheet visible={published} onClose={() => router.back()} title="Job is live">
        <View style={s.successBody}>
          <View style={s.successIcon}>
            <Ionicons name="checkmark" size={30} color="#0B3B2E" />
          </View>
          <Text style={s.successTitle}>Posted to workers</Text>
          <Text style={s.successSub}>People in this area can see it now. Applications land in your jobs list.</Text>
        </View>
      </Sheet>
    </Screen>
  );
}

const s = StyleSheet.create({
  lede: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
    marginBottom: -Spacing.one,
  },
  /** Field group: the shared Card's surface/radius/padding, without a title. */
  landmarks: {
    gap: Spacing.one,
  },
  landmarkLabel: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  landmarkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  card: {
    gap: Spacing.three,
    backgroundColor: Colors.light.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.card,
  },
  /* ---------- session planner ("when") ---------- */
  sessionCard: {
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DDE7F6',
    backgroundColor: '#F6F9FF',
  },
  sessionHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sessionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: '#DDE7F6',
  },
  sessionHeadCopy: { flex: 1, minWidth: 0, gap: 2 },
  sessionTitle: { fontFamily: Fonts.bodyBold, fontSize: 14.5, color: Colors.light.primaryDeep },
  sessionSummary: { fontFamily: Fonts.body, fontSize: 11.5, lineHeight: 15, color: Colors.light.textMuted },
  sessionBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.primaryDeep,
  },
  sessionBadgeText: { fontFamily: Fonts.bodyBold, fontSize: 9.5, letterSpacing: 0.7, color: '#75E6C1' },
  shiftRow: { flexDirection: 'row', gap: 8 },
  shiftChip: {
    flex: 1,
    gap: 1,
    minHeight: 62,
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: '#DDE7F6',
  },
  shiftChipOn: { backgroundColor: Colors.light.primaryDeep, borderColor: Colors.light.primaryDeep },
  shiftChipText: { fontFamily: Fonts.bodyBold, fontSize: 12, color: Colors.light.primaryDeep },
  shiftChipTextOn: { color: '#FFFFFF' },
  shiftChipSub: { fontFamily: Fonts.body, fontSize: 10, color: Colors.light.textMuted },
  shiftChipSubOn: { color: 'rgba(255,255,255,0.65)' },
  sessionFoot: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sessionFootText: { flex: 1, fontFamily: Fonts.body, fontSize: 11, lineHeight: 15, color: Colors.light.textMuted },
  /* ---------- popular category chips ---------- */
  popBlock: { gap: 7 },
  popLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    letterSpacing: 1,
    color: Colors.light.textMuted,
  },
  popRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  popChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.tint,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  popChipOn: { backgroundColor: Colors.light.primaryDeep, borderColor: Colors.light.primaryDeep },
  popChipText: { fontFamily: Fonts.bodySemi, fontSize: 12, color: Colors.light.primaryDeep },
  popChipTextOn: { color: '#FFFFFF' },
  descMeter: {
    marginTop: -4,
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.light.textMuted,
  },
  descMeterOk: { color: Colors.light.accentInk },
  field: {
    gap: 6,
  },
  fieldLabel: {
    ...TypeScale.label,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  input: {
    ...TypeScale.body,
    fontFamily: Fonts.body,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
    borderWidth: Border.control,
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.mid,
    paddingVertical: Spacing.mid,
    minHeight: Control.md,
  },
  /** Recolour only — a width/elevation change re-mounts the native input. */
  inputFocus: {
    borderColor: Colors.light.focus,
  },
  inputError: {
    borderColor: Colors.light.danger,
  },
  inputMultiline: {
    minHeight: 104,
    textAlignVertical: 'top',
    paddingTop: Spacing.mid,
  },
  error: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.danger,
  },
  hint: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  /* ---------- numbered section headers ---------- */
  section: { gap: 10 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  stepBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
  },
  stepBadgeDone: { backgroundColor: Colors.light.accent, borderColor: Colors.light.accent },
  stepBadgeText: { fontFamily: Fonts.bodyBold, fontSize: 11, letterSpacing: 0.3, color: Colors.light.primaryDeep },
  stepIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.tint,
  },
  stepCopy: { flex: 1, minWidth: 0, gap: 1 },
  stepTitle: { fontFamily: Fonts.bodyBold, fontSize: 14, color: Colors.light.primaryDeep },
  stepSub: { fontFamily: Fonts.body, fontSize: 11, lineHeight: 15, color: Colors.light.textMuted },
  /* ---------- live pay total ---------- */
  payHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: Colors.light.primaryDeep,
  },
  payHeroCopy: { flex: 1, minWidth: 0, gap: 2 },
  payHeroLabel: { fontFamily: Fonts.bodyBold, fontSize: 9, letterSpacing: 1.1, color: '#75E6C1' },
  payHeroValue: { fontFamily: Fonts.display, fontSize: 28, lineHeight: 34, color: '#FFFFFF' },
  payHeroValueEmpty: { fontFamily: Fonts.display, fontSize: 28, lineHeight: 34, color: 'rgba(255,255,255,0.45)' },
  payHeroMeta: { fontFamily: Fonts.body, fontSize: 10.5, lineHeight: 14, color: 'rgba(255,255,255,0.62)' },
  payHeroIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  /* ---------- post clarity meter — pale mint fill; mint is never used as text here. ---------- */
  meter: {
    gap: Spacing.two,
    backgroundColor: Colors.light.accentTint,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  meterHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  meterTitle: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  meterCountPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.72)',
  },
  meterCount: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.primaryDeep,
  },
  meterDone: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.accentInk,
  },
  meterTrack: {
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.border,
    overflow: 'hidden',
  },
  meterFill: {
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.accent,
  },
  meterHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  meterDot: {
    width: 5,
    height: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.accentInk,
  },
  meterHint: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
    flexShrink: 1,
  },
  meterNote: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  twoCol: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.mid,
  },
  col: {
    flex: 1,
    minWidth: 0,
  },
  alert: {
    backgroundColor: Colors.light.dangerSoft,
    borderWidth: Border.thin,
    borderColor: Colors.light.dangerSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.three,
  },
  alertText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.danger,
  },
  footer: {
    gap: Spacing.two,
  },
  footerNote: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  footerNoteOk: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.accentInk,
    textAlign: 'center',
  },
  /* ---------- success sheet ---------- */
  successBody: { alignItems: 'center', gap: 8, paddingVertical: 6 },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.accent,
    marginBottom: 2,
  },
  successTitle: { fontFamily: Fonts.bodyBold, fontSize: 17, color: Colors.light.primaryDeep },
  successSub: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  gateText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textMuted,
    lineHeight: 20,
  },
});
