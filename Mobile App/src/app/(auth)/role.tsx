import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DevCredits } from '@/components/DevCredits';
import { Enter } from '@/components/motion';
import { Button } from '@/components/screen';
import { disarmRolePicker } from '@/lib/authFlow';
import {
  Colors,
  Elevation,
  Fonts,
  MaxContentWidth,
  Radius,
  Spacing,
} from '@/constants/theme';
import { useT } from '@/i18n';
import { useSession } from '@/store/session';

type ChosenRole = 'worker' | 'employer';

const WORDMARK = require('../../../assets/assets/brand/swon-primary-logo.png') as ImageSourcePropType;
const WORD_ASPECT = 724 / 2172; // supplied primary logo is 2172 × 724

/**
 * Role Picker — brand pass 2026-11-04.
 *
 * Presentation only: the supplied primary logo, a centred welcome, and two
 * selection cards that carry one icon, one line and three benefit indicators
 * each. The selected card gets a mint-tinted surface, a navy border and a check
 * badge; the unselected card stays clean and fully legible (it used to be
 * dimmed, which read as "disabled" rather than "the other option").
 *
 * UNCHANGED: `selected` state, `ChosenRole` values, the one-role-per-account
 * rule (`currentRole` locks the held card and turns the CTA into a role-switch
 * request), the disabled-until-selected CTA, and both navigation destinations
 * (`/profile?role=…` and `/complaints`).
 */
export default function RoleScreen() {
  const { t } = useT();
  const router = useRouter();
  const [selected, setSelected] = useState<ChosenRole | null>(null);
  // A role that is already on the account cannot be picked again: an account
  // has exactly one, and the API refuses a self-service change. Grey it out so
  // the screen never offers a switch the server would reject.
  const currentRole = useSession((st) => st.account?.role ?? null);
  const switching = currentRole === 'worker' || currentRole === 'employer';

  /**
   * Back from the picker (hardware back or the on-screen back row) never closes
   * the app: it offers to go back to the number screen. Saying yes drops this
   * role-less session so the number screen starts clean.
   */
  const leavePicker = useCallback(async () => {
    disarmRolePicker();
    await useSession.getState().clearSession();
    router.replace('/login');
  }, [router]);

  const onBack = useCallback(() => {
    if (switching) {
      // An account that already holds a role can't "go back" — return home.
      router.replace(currentRole === 'employer' ? '/employer/profile' : '/worker/profile');
      return;
    }
    Alert.alert(t.auth.changeNumberTitle, t.auth.changeNumberBody, [
      { text: t.auth.changeNumberNo, style: 'cancel' },
      {
        text: t.auth.changeNumberYes,
        style: 'destructive',
        onPress: () => void leavePicker(),
      },
    ]);
  }, [currentRole, leavePicker, router, switching, t.auth]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const roleLabel =
    selected === 'worker' ? t.common.roleWorker : selected === 'employer' ? t.common.roleEmployer : '';

  // What kind of work the worker wants. Asked at signup (and at switch time) so
  // the database can tell temporary/weekly work from contract-basis work.
  const [workType, setWorkType] = useState<'DAILY' | 'CONTRACT'>('DAILY');
  const workTypeCards = [
    {
      key: 'DAILY' as const,
      icon: 'sunny-outline' as const,
      title: t.auth.workTypeDaily,
      hint: t.auth.workTypeDailyHint,
    },
    {
      key: 'CONTRACT' as const,
      icon: 'calendar-outline' as const,
      title: t.auth.workTypeContract,
      hint: t.auth.workTypeContractHint,
    },
  ];

  // Who the hire is for. Asked at signup because a home repair and a wedding
  // event are set up differently (headcount, proof, pay) — and it decides the
  // business type the profile is created with.
  const [hireFor, setHireFor] = useState<'PERSONAL' | 'COMMERCIAL'>('PERSONAL');
  const hireForCards = [
    {
      key: 'PERSONAL' as const,
      icon: 'home-outline' as const,
      title: t.auth.hireForPersonal,
      hint: t.auth.hireForPersonalHint,
    },
    {
      key: 'COMMERCIAL' as const,
      icon: 'business-outline' as const,
      title: t.auth.hireForCommercial,
      hint: t.auth.hireForCommercialHint,
    },
  ];

  const roleCards = [
    {
      key: 'worker' as const,
      icon: 'construct-outline' as const,
      title: t.auth.roleWorker,
      description: t.auth.roleWorkerDesc,
      benefits: t.auth.roleWorkerBenefits,
    },
    {
      key: 'employer' as const,
      icon: 'briefcase-outline' as const,
      title: t.auth.roleEmployer,
      description: t.auth.roleEmployerDesc,
      benefits: t.auth.roleEmployerBenefits,
    },
  ];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            {/* back to the number screen — never kills the app */}
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel={t.auth.changeNumberTitle}
              hitSlop={10}
              style={({ pressed }) => [styles.backRow, pressed && styles.cardPressed]}
            >
              <Ionicons name="chevron-back" size={18} color={Colors.light.primary} />
              <Text style={styles.backText}>{t.auth.changeNumberTitle}</Text>
            </Pressable>

            {/* ---- Brand + welcome ---- */}
            <Enter style={styles.brandBlock}>
              <Image
                source={WORDMARK}
                resizeMode="contain"
                style={styles.wordmark}
                accessibilityRole="image"
                accessibilityLabel="SWON"
              />
              <Text style={styles.heading} accessibilityRole="header">
                {t.auth.roleTitle}
              </Text>
              <Text style={styles.sub}>{t.auth.roleSub}</Text>
            </Enter>

            {/* ---- The two paths ---- */}
            <View style={styles.grid}>
              {roleCards.map((card, index) => {
                const active = selected === card.key;
                const locked = currentRole === card.key;
                return (
                  <Enter key={card.key} delay={90 + index * 60}>
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityLabel={card.title}
                      accessibilityState={{ selected: active, disabled: locked }}
                      disabled={locked}
                      onPress={() => setSelected(card.key)}
                      style={({ pressed }) => [
                        styles.card,
                        active && styles.cardSelected,
                        locked && styles.cardLocked,
                        pressed && !locked && styles.cardPressed,
                      ]}
                    >
                      <View style={[styles.iconTile, active && styles.iconTileActive]}>
                        <Ionicons
                          name={card.icon}
                          size={22}
                          color={active ? Colors.light.onAccent : Colors.light.accentInk}
                        />
                      </View>

                      <View style={styles.cardContent}>
                        <Text style={styles.cardTitle}>{card.title}</Text>
                        <Text style={styles.cardDesc}>{card.description}</Text>

                        <View style={styles.benefits}>
                          {card.benefits.map((benefit) => (
                            <View key={benefit} style={styles.benefitRow}>
                              <Ionicons
                                name="checkmark-circle"
                                size={14}
                                color={Colors.light.accentInk}
                              />
                              <Text style={styles.benefitText}>{benefit}</Text>
                            </View>
                          ))}
                        </View>
                      </View>

                      {active ? (
                        <View style={styles.checkBadge}>
                          <Ionicons name="checkmark" size={14} color={Colors.light.onPrimary} />
                        </View>
                      ) : null}

                      {locked ? (
                        <View style={styles.lockedPill} pointerEvents="none">
                          <Text style={styles.lockedPillText}>{t.auth.roleYouAre}</Text>
                        </View>
                      ) : null}
                    </Pressable>
                  </Enter>
                );
              })}
            </View>

            {/* ---- Work type (workers only) ---- */}
            {selected === 'worker' ? (
              <Enter delay={180} style={styles.workBlock}>
                <Text style={styles.workLabel}>{t.auth.workTypeLabel}</Text>
                <Text style={styles.workNote}>{t.auth.workTypeNote}</Text>
                <View style={styles.workRow}>
                  {workTypeCards.map((w) => {
                    const picked = workType === w.key;
                    return (
                      <Pressable
                        key={w.key}
                        accessibilityRole="radio"
                        accessibilityLabel={`${w.title}. ${w.hint}`}
                        accessibilityState={{ selected: picked }}
                        onPress={() => setWorkType(w.key)}
                        style={({ pressed }) => [
                          styles.workCard,
                          picked && styles.workCardActive,
                          pressed && styles.cardPressed,
                        ]}
                      >
                        <Ionicons
                          name={w.icon}
                          size={17}
                          color={picked ? Colors.light.accentInk : Colors.light.textMuted}
                        />
                        <Text style={[styles.workCardTitle, picked && styles.workCardTitleActive]}>
                          {w.title}
                        </Text>
                        <Text style={[styles.workCardHint, picked && styles.workCardHintActive]}>
                          {w.hint}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Enter>
            ) : null}

            {/* ---- hiring for (employers only) ---- */}
            {selected === 'employer' ? (
              <Enter delay={180} style={styles.workBlock}>
                <Text style={styles.workLabel}>{t.auth.hireForLabel}</Text>
                <Text style={styles.workNote}>{t.auth.hireForNote}</Text>
                <View style={styles.workRow}>
                  {hireForCards.map((h) => {
                    const picked = hireFor === h.key;
                    return (
                      <Pressable
                        key={h.key}
                        accessibilityRole="radio"
                        accessibilityLabel={`${h.title}. ${h.hint}`}
                        accessibilityState={{ selected: picked }}
                        onPress={() => setHireFor(h.key)}
                        style={({ pressed }) => [
                          styles.workCard,
                          picked && styles.workCardActive,
                          pressed && styles.cardPressed,
                        ]}
                      >
                        <Ionicons
                          name={h.icon}
                          size={17}
                          color={picked ? Colors.light.accentInk : Colors.light.textMuted}
                        />
                        <Text style={[styles.workCardTitle, picked && styles.workCardTitleActive]}>
                          {h.title}
                        </Text>
                        <Text style={[styles.workCardHint, picked && styles.workCardHintActive]}>
                          {h.hint}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Enter>
            ) : null}

            {/* ---- Action ---- */}
            <Enter delay={210} style={styles.actions}>
              <Button
                variant="primary"
                size="lg"
                label={
                  switching
                    ? t.auth.roleRequestSwitch
                    : roleLabel
                      ? t.auth.roleContinueAs(roleLabel)
                      : t.auth.roleContinue
                }
                disabled={!selected}
                onPress={() => {
                  if (!selected) return;
                  if (switching) {
                    // A role is already on the account — the switch itself lives
                    // on that role's profile (reason, then immediate flip).
                    router.replace(currentRole === 'employer' ? '/employer/profile' : '/worker/profile');
                    return;
                  }
                  router.push({
                    pathname: '/profile',
                    params: {
                      role: selected,
                      ...(selected === 'worker' ? { workType } : {}),
                      ...(selected === 'employer' ? { hireFor } : {}),
                    },
                  });
                  disarmRolePicker();
                }}
              />
            </Enter>

            <Text style={styles.note}>{t.auth.roleNote}</Text>

            <DevCredits />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.light.background, // #F3F6F9
  },
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.four,
    flexGrow: 1,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexGrow: 1,
  },

  // ---- brand ----
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    paddingVertical: 6,
    paddingRight: 8,
    marginBottom: Spacing.two,
  },
  backText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.light.primary,
  },
  brandBlock: {
    marginBottom: Spacing.five,
    alignItems: 'center',
  },
  wordmark: {
    width: 138,
    height: Math.round(138 * WORD_ASPECT),
    marginBottom: Spacing.three,
  },
  heading: {
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.4,
    fontFamily: Fonts.display,
    color: Colors.light.primary,
    textAlign: 'center',
  },
  sub: {
    marginTop: Spacing.one + 2,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },

  // ---- cards ----
  grid: {
    gap: Spacing.mid,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.mid + 2,
    padding: Spacing.three + 2,
    borderRadius: Radius.lg + 2, // 20
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    ...Elevation.card,
  },
  cardSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.accentTint,
  },
  cardLocked: {
    // the held role is not pickable — a soft surface, never a dimmed one
    backgroundColor: Colors.light.neutralSoft,
    borderColor: Colors.light.border,
  },
  cardPressed: {
    opacity: 0.92,
  },
  iconTile: {
    width: 46,
    height: 46,
    borderRadius: Radius.md + 2,
    backgroundColor: Colors.light.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconTileActive: {
    backgroundColor: Colors.light.accent,
  },
  cardContent: {
    flex: 1,
    gap: 3,
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.primary,
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },

  // ---- benefit indicators (one icon + one line, no pill soup) ----
  benefits: {
    marginTop: Spacing.two + 2,
    gap: 5,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  benefitText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 15,
    fontFamily: Fonts.bodyMedium,
    color: Colors.light.textSecondary,
  },

  // ---- indicators ----
  checkBadge: {
    position: 'absolute',
    top: Spacing.mid,
    right: Spacing.mid,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedPill: {
    position: 'absolute',
    top: Spacing.mid,
    right: Spacing.mid,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.light.neutralSoft,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  lockedPillText: {
    fontSize: 10.5,
    lineHeight: 14,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textSecondary,
  },

  // ---- action ----
  actions: {
    marginTop: Spacing.five,
  },
  note: {
    marginTop: Spacing.three,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },

  // ---- work type (temporary / weekly vs contract basis) ----
  workBlock: {
    marginTop: Spacing.four,
  },
  workLabel: {
    fontSize: 11,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    fontFamily: Fonts.bodyBold,
    color: Colors.light.textMuted,
  },
  workNote: {
    marginTop: 2,
    marginBottom: Spacing.two,
    fontSize: 12.5,
    lineHeight: 17,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  workRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  workCard: {
    flex: 1,
    gap: 4,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  workCardActive: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.accentTint,
  },
  workCardTitle: {
    fontSize: 14,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
  },
  workCardTitleActive: {
    color: Colors.light.primary,
  },
  workCardHint: {
    fontSize: 11.5,
    lineHeight: 16,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  workCardHintActive: {
    color: Colors.light.accentInk,
  },
});
