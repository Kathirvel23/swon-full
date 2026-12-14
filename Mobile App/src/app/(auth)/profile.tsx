'use no memo'; // React Compiler is incompatible with react-hook-form v7 Controller (drops keystrokes in controlled inputs) — opt this file out.
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { z } from 'zod';

import { errorMessage } from '@/api/client';
import { authApi, type OnboardInput } from '@/api/auth';
import { LocationPicker, type LocationResult } from '@/components/LocationPicker';
import { Button, Screen } from '@/components/screen';
import { Colors, Elevation, Fonts, Radius, Spacing, Touch, TypeScale } from '@/constants/theme';
import { useT } from '@/i18n';
import { useSession } from '@/store/session';

const workerSchema = z.object({
  fullName: z.string().min(2).max(120),
  bio: z.string().max(500),
  experienceYears: z.string(),
});

const employerSchema = z.object({
  orgName: z.string().min(2).max(120),
  contactName: z.string().min(2).max(120),
  city: z.string().min(2).max(60),
  addressLine: z.string().min(3).max(255),
});

type WorkerValues = z.infer<typeof workerSchema>;
type EmployerValues = z.infer<typeof employerSchema>;
type RouteParams = { role?: string };

/** Prototype `.field` — label above, canvas pill box, focus ring, inline error. */
function PillField({
  label,
  error,
  ...input
}: { label: string; error?: string } & TextInputProps) {
  const [focused, setFocused] = useState(false);
  const multiline = input.multiline === true;
  return (
    <View collapsable={false} style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        collapsable={false}
        style={[
          styles.fieldBox,
          multiline && styles.fieldBoxMultiline,
          focused && styles.fieldBoxFocus,
          error != null && styles.fieldBoxError,
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={Colors.light.textMuted}
          {...input}
          onFocus={(e) => { setFocused(true); input.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); input.onBlur?.(e); }}
          style={[styles.fieldInput, multiline && styles.fieldInputMultiline]}
        />
      </View>
      {error != null ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

// --- Step Indicator ---
function StepIndicator({ current, steps, color }: { current: number; steps: { key: number; label: string }[]; color: string }) {
  return (
    <View style={styles.stepRow}>
      {steps.map((s, i) => {
        const isActive = s.key <= current;
        const isCurrent = s.key === current;
        return (
          <View key={s.key} style={styles.stepItem}>
            <View style={[
              styles.stepDot,
              isActive && styles.stepDotActive,
              isCurrent && styles.stepDotCurrent,
              { backgroundColor: isActive ? color : Colors.light.border },
            ]}>
              {isActive && <Ionicons name="checkmark" size={10} color={Colors.light.onPrimary} />}
            </View>
            <Text style={[
              styles.stepLabel,
              isActive && styles.stepLabelActive,
              isCurrent && styles.stepLabelCurrent,
            ]}>{s.label}</Text>
            {i < steps.length - 1 && (
              <View style={[
                styles.stepLine,
                isActive && i < current && { backgroundColor: color },
              ]} />
            )}
          </View>
        );
      })}
    </View>
  );
}

// --- Skill Chip ---
function SkillChip({ skill, selected, onPress, color }: { skill: { publicId: string; name: string }; selected: boolean; onPress: () => void; color: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={skill.name}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
      styles.skillChip,
      selected && styles.skillChipSelected,
      { backgroundColor: selected ? color : `${color}15`, borderColor: selected ? color : `${color}66` },
      pressed && { opacity: 0.8 },
    ]}>
      <Text style={[
        styles.skillChipText,
        { color: selected ? Colors.light.onPrimary : color },
      ]}>{skill.name}</Text>
    </Pressable>
  );
}

// --- Work Type Card ---
function WorkTypeCard({ type, label, hint, icon, selected, color, onPress }: {
  type: 'DAILY' | 'CONTRACT';
  label: string; hint: string; icon: keyof typeof Ionicons.glyphMap;
  selected: boolean; color: string; onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={12} style={({ pressed }) => [
      styles.workTypeCard,
      selected && styles.workTypeCardSelected,
      { borderColor: selected ? color : Colors.light.border },
      pressed && { opacity: 0.9 },
    ]}>
      <View style={styles.workTypeCardRow}>
        <View style={[
          styles.workTypeIcon,
          { backgroundColor: selected ? color : `${color}15` },
        ]}>
          <Ionicons name={icon} size={22} color={selected ? Colors.light.onPrimary : color} />
        </View>
        <View style={styles.workTypeText}>
          <Text style={[
            styles.workTypeLabel,
            selected && { color: color },
          ]}>{label}</Text>
          <Text style={styles.workTypeHint}>{hint}</Text>
        </View>
      </View>
      <View style={[
        styles.workTypeCheck,
        { backgroundColor: selected ? color : Colors.light.border },
        { opacity: selected ? 1 : 0, transform: [{ scale: selected ? 1 : 0.5 }] },
      ]}>
        <Ionicons name="checkmark" size={14} color={Colors.light.onPrimary} />
      </View>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { t } = useT();
  const router = useRouter();
  const session = useSession();
  const params = useLocalSearchParams<RouteParams>();
  const role: 'worker' | 'employer' = params.role === 'employer' ? 'employer' : 'worker';

  // --- Steps ---
  type WorkerStep = 1 | 2 | 3;
  type EmployerStep = 1 | 2 | 3;

  const WORKER_STEPS = [{ key: 1, label: 'Info' }, { key: 2, label: 'Skills' }, { key: 3, label: 'Work Type' }];
  const EMPLOYER_STEPS = [{ key: 1, label: 'Business' }, { key: 2, label: 'Location' }, { key: 3, label: 'Address' }];

  // Worker state
  const [workerStep, setWorkerStep] = useState<WorkerStep>(1);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [areaTouched, setAreaTouched] = useState(false);
  const [areaSearch, setAreaSearch] = useState('');
  const [areaOpen, setAreaOpen] = useState(false);
  const [workerSkills, setWorkerSkills] = useState<Set<string>>(new Set());
  const [skillQuery, setSkillQuery] = useState('');
  const [workerWorkType, setWorkerWorkType] = useState<'DAILY' | 'CONTRACT' | null>(null);
  const [workTypeTouched, setWorkTypeTouched] = useState(false);
  const [workerCity, setWorkerCity] = useState<string | null>(null);

  // Employer state
  const [employerStep, setEmployerStep] = useState<EmployerStep>(1);
  const [employerArea, setEmployerArea] = useState<{ publicId: string; city: string; name: string } | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const catalog = useQuery({ queryKey: ['catalog'], queryFn: authApi.catalog, retry: 1 });

  const workerForm = useForm<WorkerValues>({ defaultValues: { fullName: '', bio: '', experienceYears: '' } });
  const employerForm = useForm<EmployerValues>({ defaultValues: { orgName: '', contactName: '', city: '', addressLine: '' } });

  const finish = async (me: { account: { publicId: string; status: string }; role: 'worker' | 'employer' }) => {
    session.setAccount({ publicId: me.account.publicId, role: me.role, status: me.account.status });
    router.replace(role === 'employer' ? '/employer' : '/worker');
  };

  const onLocationResolve = (result: LocationResult) => {
    setEmployerArea(result.area ?? null);
    if (result.city) employerForm.setValue('city', result.city, { shouldValidate: true });
    if (result.address) employerForm.setValue('addressLine', result.address, { shouldValidate: true });
    if (result.area) setEmployerStep(3);
  };

  const onWorkerLocationResolve = (result: LocationResult) => {
    if (result.area) { setAreaId(result.area.publicId); setAreaTouched(false); }
    if (result.city) setWorkerCity(result.city);
  };

  const submitWorker = async (values: WorkerValues) => {
    setFormError(null);
    setWorkTypeTouched(true);
    if (!workerWorkType) { setFormError(t.auth.workTypeRequired); return; }
    setSaving(true);
    try {
      const input: OnboardInput = {
        role: 'worker',
        fullName: values.fullName.trim(),
        ...(values.bio.trim() ? { bio: values.bio.trim() } : {}),
        ...(values.experienceYears.trim()
          ? { experienceYears: Math.min(50, Math.max(0, Number(values.experienceYears) || 0)) }
          : {}),
        ...(workerSkills.size > 0 ? { skills: [...workerSkills] } : {}),
        ...(areaId ? { areaId } : {}),
        ...(workerCity ? { city: workerCity } : {}),
        workType: workerWorkType,
      };
      await finish(await authApi.onboard(input));
    } catch (error) { setFormError(errorMessage(error)); }
    finally { setSaving(false); }
  };

  const submitEmployer = async (values: EmployerValues) => {
    setFormError(null);
    if (!employerArea) { setFormError(t.auth.locationRequired); return; }
    setSaving(true);
    try {
      const input: OnboardInput = {
        role: 'employer',
        orgName: values.orgName.trim(),
        contactName: values.contactName.trim(),
        city: values.city.trim(),
        addressLine: values.addressLine.trim(),
        areaId: employerArea.publicId,
      };
      await finish(await authApi.onboard(input));
    } catch (error) { setFormError(errorMessage(error)); }
    finally { setSaving(false); }
  };

  const workerSkillOptions = useMemo(() => {
    const order = new Map((catalog.data?.categories ?? []).map((c, i) => [c.name, i]));
    return (catalog.data?.skills ?? [])
      .map((s) => ({ publicId: s.publicId, name: s.name, categoryName: s.categoryName ?? null }))
      .sort((a, b) => {
        const ai = a.categoryName ? (order.get(a.categoryName) ?? 999) : 1000;
        const bi = b.categoryName ? (order.get(b.categoryName) ?? 999) : 1000;
        return ai - bi || a.name.localeCompare(b.name);
      });
  }, [catalog.data]);

  const workerSkillGroups = useMemo(() => {
    const needle = skillQuery.trim().toLowerCase();
    const groups = new Map<string, typeof workerSkillOptions>();
    workerSkillOptions
      .filter((s) => (needle ? s.name.toLowerCase().includes(needle) : true))
      .forEach((s) => {
        const cat = s.categoryName ?? 'Other';
        if (!groups.has(cat)) groups.set(cat, []);
        groups.get(cat)!.push(s);
      });
    return groups;
  }, [workerSkillOptions, skillQuery]);

  // react-hooks/incompatible-library: useForm().watch() can never be memoized
  // safely, so the bio field reads through useWatch (same value, same re-render).
  const bioValue = useWatch({ control: workerForm.control, name: 'bio' });
  const fullNameValue = useWatch({ control: workerForm.control, name: 'fullName' });
  const orgNameValue = useWatch({ control: employerForm.control, name: 'orgName' });
  const contactNameValue = useWatch({ control: employerForm.control, name: 'contactName' });

  // --- Renderers ---

  const renderWorkerStep1 = () => (
    <View style={styles.stepCard}>
      <Controller control={workerForm.control} name="fullName" rules={{ validate: (v) => workerSchema.shape.fullName.safeParse(v).success || t.auth.nameInvalid }} render={({ field: { onChange, onBlur, value } }) => <PillField label={t.auth.fullName} error={workerForm.formState.errors.fullName?.message} placeholder={t.auth.fullNamePlaceholder} value={value} onChangeText={onChange} onBlur={onBlur} />} />
      <PillField label={t.auth.bio} placeholder={t.auth.bioPlaceholder} multiline value={bioValue} onChangeText={(v) => workerForm.setValue('bio', v)} onBlur={() => workerForm.trigger('bio')} />
    </View>
  );

  const renderWorkerStep2 = () => (
    <View style={styles.stepCard}>
      <Text style={styles.sectionLabel}>{t.auth.fieldOfWork}</Text>
      <Text style={styles.sectionHint}>{t.auth.fieldOfWorkNote}</Text>
      {catalog.isLoading ? <View style={styles.loadingRow}><Text style={styles.muted}>{t.common.loading}</Text></View> : (
        <View style={styles.skillGroups}>
          <TextInput
            value={skillQuery}
            onChangeText={setSkillQuery}
            placeholder={t.common.search}
            placeholderTextColor={Colors.light.textMuted}
            style={styles.skillSearch}
            returnKeyType="search"
            accessibilityLabel={t.common.search}
          />
          {Array.from(workerSkillGroups.entries()).map(([category, skills]) => (
            <View key={category} style={styles.skillGroup}>
              <Text style={styles.skillCategory}>{category}</Text>
              <View style={styles.chipRow}>
                {skills.map((skill) => (
                  <SkillChip key={skill.publicId} skill={skill} selected={workerSkills.has(skill.publicId)} onPress={() => { const next = new Set(workerSkills); if (next.has(skill.publicId)) { next.delete(skill.publicId); } else if (next.size < 3) { next.add(skill.publicId); } setWorkerSkills(next); }} color={Colors.light.primary} />
                ))}
              </View>
            </View>
          ))}
          {workerSkillGroups.size === 0 ? <Text style={styles.muted}>{t.auth.skillsNoMatch}</Text> : null}
        </View>
      )}
      <Text style={styles.fieldHint}>{workerSkills.size}/3 {t.auth.fieldOfWorkCount(workerSkills.size)}</Text>
    </View>
  );

  const renderWorkerStep3 = () => (
    <View style={styles.stepCard}>
      <Text style={styles.sectionLabel}>{t.auth.workTypeLabel}</Text>
      <View style={styles.workTypeRow}>
        <WorkTypeCard type="DAILY" label={t.auth.workTypeDaily} hint={t.auth.workTypeDailyHint} icon="calendar-outline" selected={workerWorkType === 'DAILY'} color={Colors.light.primary} onPress={() => { setWorkTypeTouched(true); setWorkerWorkType('DAILY'); setFormError(null); }} />
        <WorkTypeCard type="CONTRACT" label={t.auth.workTypeContract} hint={t.auth.workTypeContractHint} icon="briefcase-outline" selected={workerWorkType === 'CONTRACT'} color={Colors.light.warning} onPress={() => { setWorkTypeTouched(true); setWorkerWorkType('CONTRACT'); setFormError(null); }} />
      </View>
      {workTypeTouched && !workerWorkType ? <Text style={styles.fieldError}>{t.auth.workTypeRequired}</Text> : <Text style={styles.fieldHint}>{t.auth.workTypeNote}</Text>}
    </View>
  );

  const renderWorkerArea = () => {
    const areas = (catalog.data?.areas ?? []).filter((a) => {
      const needle = areaSearch.trim().toLowerCase();
      if (!needle) return true;
      return `${a.city} ${a.name}`.toLowerCase().includes(needle);
    });
    const selected = areas.find((a) => a.publicId === areaId);

    return (
      <View style={styles.field}>
        <LocationPicker compact label={t.auth.areaPick} areas={catalog.data?.areas ?? []} onResolve={onWorkerLocationResolve} />
        <Text style={styles.fieldHint}>{t.auth.areaManualHint}</Text>
        <Pressable
          onPress={() => { setAreaTouched(true); setAreaOpen(true); }}
          accessibilityRole="button"
          accessibilityLabel={t.auth.areaPick}
          accessibilityState={{ expanded: areaOpen }}
          style={[styles.fieldBox, areaId != null && styles.fieldBoxSelected]}
        >
          <Text style={[styles.fieldInput, areaId == null && styles.areaPlaceholder]} numberOfLines={1}>
            {selected ? `${selected.city} · ${selected.name}` : t.auth.areaPlaceholder}
          </Text>
          <Ionicons name="chevron-down" size={18} color={Colors.light.textMuted} />
        </Pressable>
        {areaTouched && !areaId ? <Text style={styles.fieldError}>{t.auth.areaRequired}</Text> : null}

        <Modal visible={areaOpen} transparent animationType="fade" onRequestClose={() => setAreaOpen(false)}>
          <Pressable style={styles.modalBackdrop} accessibilityRole="button" accessibilityLabel={t.common.cancel} onPress={() => setAreaOpen(false)}>
            <Pressable style={styles.modalCard} accessible={false} onPress={() => {}}>
              <Text style={styles.modalTitle}>{t.auth.areaPick}</Text>
              <TextInput placeholder={t.auth.areaSearch} placeholderTextColor={Colors.light.textMuted} value={areaSearch} onChangeText={setAreaSearch} style={[styles.fieldBox, styles.areaSearchInput]} />
              <ScrollView style={styles.areaScroll} keyboardShouldPersistTaps="handled">
                {areas.map((area) => {
                  const active = areaId === area.publicId;
                  return (
                    <Pressable
                      key={area.publicId}
                      onPress={() => { setAreaId(area.publicId); setAreaOpen(false); }}
                      accessibilityRole="button"
                      accessibilityLabel={`${area.city} · ${area.name}`}
                      accessibilityState={{ selected: active }}
                      style={[styles.dropdownRow, active && styles.dropdownRowSelected]}
                    >
                      <Text style={[styles.dropdownRowText, active && styles.dropdownRowTextSelected]}>{area.city} · {area.name}</Text>
                      {active && <Ionicons name="checkmark" size={16} color={Colors.light.primary} />}
                    </Pressable>
                  );
                })}
                {areas.length === 0 && <Text style={styles.muted}>{t.auth.areaEmpty}</Text>}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    );
  };

  const renderEmployerStep1 = () => (
    <View style={styles.stepCard}>
      <Controller control={employerForm.control} name="orgName" rules={{ validate: (v) => employerSchema.shape.orgName.safeParse(v).success || t.auth.nameInvalid }} render={({ field: { onChange, onBlur, value } }) => <PillField label={t.auth.orgName} error={employerForm.formState.errors.orgName?.message} placeholder={t.auth.orgNamePlaceholder} value={value} onChangeText={onChange} onBlur={onBlur} />} />
      <Controller control={employerForm.control} name="contactName" rules={{ validate: (v) => employerSchema.shape.contactName.safeParse(v).success || t.auth.nameInvalid }} render={({ field: { onChange, onBlur, value } }) => <PillField label={t.auth.contactName} error={employerForm.formState.errors.contactName?.message} placeholder={t.auth.contactNamePlaceholder} value={value} onChangeText={onChange} onBlur={onBlur} />} />
    </View>
  );

  const renderEmployerStep2 = () => (
    <View style={styles.stepCard}>
      <LocationPicker label={t.auth.areaPick} areas={catalog.data?.areas ?? []} onResolve={onLocationResolve} />
    </View>
  );

  const renderEmployerStep3 = () => (
    <View style={styles.stepCard}>
      <Controller control={employerForm.control} name="city" rules={{ validate: (v) => employerSchema.shape.city.safeParse(v).success || t.auth.cityInvalid }} render={({ field: { onChange, onBlur, value } }) => <PillField label={t.auth.city} error={employerForm.formState.errors.city?.message} placeholder={t.auth.cityPlaceholder} value={value} onChangeText={onChange} onBlur={onBlur} />} />
      <Controller control={employerForm.control} name="addressLine" rules={{ validate: (v) => employerSchema.shape.addressLine.safeParse(v).success || t.auth.addressInvalid }} render={({ field: { onChange, onBlur, value } }) => <PillField label={t.auth.addressLine} error={employerForm.formState.errors.addressLine?.message} placeholder={t.auth.addressPlaceholder} value={value} onChangeText={onChange} onBlur={onBlur} />} />
    </View>
  );

  // --- Worker ---
  if (role === 'worker') {
    const isStep1Valid = (fullNameValue ?? '').length >= 2;
    const isStep2Valid = workerSkills.size > 0;

    return (
      <Screen title={t.auth.profileWorkerTitle}>
        <Text style={styles.lead}>{t.auth.profileWorkerNote}</Text>
        <StepIndicator current={workerStep} steps={WORKER_STEPS} color={Colors.light.primary} />
        <View style={styles.content}>
          {workerStep === 1 && renderWorkerStep1()}
          {workerStep === 2 && renderWorkerStep2()}
          {workerStep === 3 && (
            <>
              {renderWorkerArea()}
              {renderWorkerStep3()}
            </>
          )}
        </View>
        <View style={styles.navRow}>
          <Button variant="ghost" size="md" label={t.common.back} disabled={workerStep === 1} onPress={() => setWorkerStep((s) => (s > 1 ? (s - 1 as WorkerStep) : 1))} />
          <Button
            variant="primary"
            size="lg"
            label={workerStep === 3 ? (saving ? t.auth.creating : t.auth.createProfile) : t.common.next}
            disabled={saving || (workerStep === 1 && !isStep1Valid) || (workerStep === 2 && !isStep2Valid)}
            onPress={() => {
              if (workerStep === 1 && isStep1Valid) setWorkerStep(2);
              else if (workerStep === 2 && isStep2Valid) setWorkerStep(3);
              else if (workerStep === 3) workerForm.handleSubmit((v) => void submitWorker(v))();
            }}
          />
        </View>
        {formError && <Text style={styles.formError}>{formError}</Text>}
      </Screen>
    );
  }

  // --- Employer ---
  const isStep1Valid = (orgNameValue ?? '').length >= 2 && (contactNameValue ?? '').length >= 2;
  const isStep2Valid = !!employerArea;

  return (
    <Screen title={t.auth.profileEmployerTitle}>
      <Text style={styles.lead}>{t.auth.profileEmployerNote}</Text>
      <StepIndicator current={employerStep} steps={EMPLOYER_STEPS} color={Colors.light.warning} />
      <View style={styles.content}>
        {employerStep === 1 && renderEmployerStep1()}
        {employerStep === 2 && renderEmployerStep2()}
        {employerStep === 3 && renderEmployerStep3()}
      </View>
      <View style={styles.navRow}>
        <Button variant="ghost" size="md" label={t.common.back} disabled={employerStep === 1} onPress={() => setEmployerStep((s) => (s > 1 ? (s - 1 as EmployerStep) : 1))} />
        <Button
          variant="primary"
          size="lg"
          label={employerStep === 3 ? (saving ? t.auth.creating : t.auth.createProfile) : t.common.next}
          disabled={saving || (employerStep === 1 && !isStep1Valid) || (employerStep === 2 && !isStep2Valid)}
          onPress={() => {
            if (employerStep === 1 && isStep1Valid) setEmployerStep(2);
            else if (employerStep === 2 && isStep2Valid) setEmployerStep(3);
            else if (employerStep === 3) employerForm.handleSubmit((v) => void submitEmployer(v))();
          }}
        />
      </View>
      {formError && <Text style={styles.formError}>{formError}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Original styles
  lead: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  card: {
    gap: Spacing.three,
    backgroundColor: Colors.light.card,
    borderRadius: Radius.xl,
    padding: Spacing.four,
    ...Elevation.lift,
  },
  field: {
    gap: Spacing.half,
  },
  fieldLabel: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Colors.light.textMuted,
  },
  fieldBox: {
    minHeight: Touch.min,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
  },
  fieldBoxMultiline: {
    minHeight: 96,
    borderRadius: Radius.lg,
    justifyContent: 'flex-start',
  },
  fieldBoxFocus: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.card,
  },
  fieldBoxError: {
    borderColor: Colors.light.danger,
    backgroundColor: Colors.light.card,
  },
  fieldInput: {
    ...TypeScale.body,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
    paddingVertical: Spacing.half,
  },
  fieldInputMultiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  fieldError: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.danger,
  },
  fieldHint: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  areaSearch: {
    minHeight: Touch.min,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.light.background,
    color: Colors.light.text,
    ...TypeScale.body,
    fontFamily: Fonts.bodyBold,
  },
  areaScroll: {
    maxHeight: 180,
  },
  areaSearchInput: {
    borderWidth: 1.5,
    marginBottom: Spacing.two,
  },
  areaPlaceholder: {
    color: Colors.light.textMuted,
  },
  fieldBoxSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.card,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 30, 28, 0.5)',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  modalCard: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.xl,
    padding: Spacing.three,
    maxHeight: '70%',
    gap: Spacing.two,
    ...Elevation.pop,
  },
  modalTitle: {
    fontFamily: Fonts.display,
    fontSize: 18,
    lineHeight: 24,
    color: Colors.light.text,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
  },
  dropdownRowSelected: {
    backgroundColor: Colors.light.tint,
  },
  dropdownRowText: {
    ...TypeScale.body,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
    flexShrink: 1,
  },
  dropdownRowTextSelected: {
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primaryDark,
  },
  muted: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    paddingVertical: Spacing.one,
  },
  chip: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    marginBottom: Spacing.one,
    backgroundColor: Colors.light.card,
    alignSelf: 'flex-start',
  },
  chipActive: {
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.primary,
  },
  chipText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  chipTextActive: {
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primaryDark,
  },

  // --- New styles for step-based UI ---
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.four, gap: 4 },
  stepItem: { flex: 1, alignItems: 'center', gap: Spacing.one },
  stepDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: Colors.light.border, backgroundColor: Colors.light.card, alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { borderWidth: 0 },
  stepDotCurrent: { transform: [{ scale: 1.1 }] },
  stepLine: { position: 'absolute', top: 14, left: 32, right: -32, height: 2, backgroundColor: Colors.light.border },
  stepLabel: { fontSize: 10, lineHeight: 13, fontFamily: Fonts.bodyBold, color: Colors.light.textMuted, textAlign: 'center' },
  stepLabelActive: { color: Colors.light.text },
  stepLabelCurrent: { fontFamily: Fonts.bodyExtra, color: Colors.light.primaryDeep },
  stepCard: { marginBottom: Spacing.three, backgroundColor: Colors.light.card, borderRadius: Radius.lg, padding: Spacing.three, ...Elevation.card },
  sectionLabel: { fontSize: 14, lineHeight: 19, fontFamily: Fonts.bodyBold, color: Colors.light.text, marginBottom: Spacing.one },
  sectionHint: { fontSize: 12.5, lineHeight: 17, fontFamily: Fonts.body, color: Colors.light.textMuted, marginBottom: Spacing.two },
  loadingRow: { paddingVertical: Spacing.three, alignItems: 'center' },
  skillGroups: { gap: Spacing.three },
  skillGroup: { gap: Spacing.one },
  skillCategory: { fontSize: 12, lineHeight: 16, fontFamily: Fonts.bodyExtra, color: Colors.light.textMuted, marginBottom: Spacing.one },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  skillSearch: { minHeight: 44, borderWidth: 1, borderColor: Colors.light.border, borderRadius: Radius.pill, paddingHorizontal: Spacing.three, fontFamily: Fonts.body, fontSize: 14, color: Colors.light.text, backgroundColor: Colors.light.surface },
  skillChip: { flexGrow: 1, flexBasis: '31%', alignItems: 'center', paddingVertical: 9, paddingHorizontal: 10, borderRadius: Radius.pill, borderWidth: 1 },
  skillChipSelected: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
  skillChipText: { fontSize: 13, lineHeight: 17, fontFamily: Fonts.bodyBold },
  workTypeRow: { flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.one },
  workTypeCard: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.three, borderRadius: Radius.lg, borderWidth: 1.5, backgroundColor: Colors.light.card, ...Elevation.card },
  workTypeCardSelected: { borderWidth: 2, backgroundColor: Colors.light.tint, ...Elevation.lift },
  workTypeCardRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  workTypeIcon: { width: 44, height: 44, borderRadius: Radius.btn, alignItems: 'center', justifyContent: 'center' },
  workTypeText: { flex: 1 },
  workTypeLabel: { fontSize: 15, lineHeight: 20, fontFamily: Fonts.display, color: Colors.light.text },
  workTypeHint: { fontSize: 11.5, lineHeight: 15, fontFamily: Fonts.body, color: Colors.light.textMuted, marginTop: 1 },
  workTypeCheck: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.light.card },
  content: { gap: Spacing.three },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.two, gap: Spacing.two },
  formError: { marginTop: Spacing.two, fontSize: 13.5, lineHeight: 18, fontFamily: Fonts.bodyBold, color: Colors.light.danger, textAlign: 'center' },
});