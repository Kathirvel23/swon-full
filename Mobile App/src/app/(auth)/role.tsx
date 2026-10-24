import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Enter } from '@/components/motion';
import { Button } from '@/components/screen';
import {
  Colors,
  Elevation,
  Fonts,
  MaxContentWidth,
  Radius,
  Spacing,
  TypeScale,
} from '@/constants/theme';
import { useT } from '@/i18n';

type ChosenRole = 'worker' | 'employer';

const WORDMARK = require('../../../assets/brand/swon-wordmark.png') as ImageSourcePropType;
const WORD_ASPECT = 323 / 1119;

/**
 * Role Picker — V2: Conversion-focused, benefit-led, animated.
 * Each card shows the CORE VALUE, not just features.
 * Animated selection with spring physics. Clear visual hierarchy.
 */
export default function RoleScreen() {
  const { t } = useT();
  const router = useRouter();
  const [selected, setSelected] = useState<ChosenRole | null>(null);

  // Animated values for each card
  const workerAnim = useState(new Animated.Value(0))[0];
  const employerAnim = useState(new Animated.Value(0))[0];

  const animateSelect = (role: ChosenRole) => {
    const targetAnim = role === 'worker' ? workerAnim : employerAnim;
    const otherAnim = role === 'worker' ? employerAnim : workerAnim;

    Animated.parallel([
      Animated.timing(targetAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(otherAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();

    setSelected(role);
  };

  const roleLabel =
    selected === 'worker' ? t.common.roleWorker : selected === 'employer' ? t.common.roleEmployer : '';

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inner}>
            {/* ---- Brand + Welcome ---- */}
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

            {/* ---- The Two Paths — Animated Cards ---- */}
            <View style={styles.grid}>
              {/* Worker Card */}
              <Enter delay={90}>
                <Animated.View
                  style={[
                    styles.card,
                    styles.cardWorker,
                    workerAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '0%'], // placeholder for transform
                    }),
                  ]}
                >
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: selected === 'worker' }}
                    accessibilityLabel={t.auth.roleWorker}
                    onPress={() => animateSelect('worker')}
                    style={({ pressed }) => [
                      styles.cardPressable,
                      selected === 'worker' && styles.cardSelected,
                      pressed && styles.cardPressed,
                    ]}
                    hitSlop={12}
                  >
                    {/* Icon + Gradient Tile */}
                    <Animated.View
                      style={[
                        styles.iconTile,
                        {
                          backgroundColor: selected === 'worker'
                            ? Colors.light.primary
                            : Colors.light.card,
                        },
                      ]}
                    >
                      <Ionicons
                        name="construct-outline"
                        size={24}
                        color={selected === 'worker' ? Colors.light.onPrimary : Colors.light.primary}
                      />
                    </Animated.View>

                    {/* Content */}
                    <View style={styles.cardContent}>
                      <Text style={[
                        styles.cardTitle,
                        selected === 'worker' && styles.cardTitleSelected,
                      ]}>
                        {t.auth.roleWorker}
                      </Text>
                      <Text style={[
                        styles.cardDesc,
                        selected === 'worker' && styles.cardDescSelected,
                      ]}>
                        {t.auth.roleWorkerDesc}
                      </Text>

                      {/* Benefit chips — animated */}
                      <Animated.View
                        style={[
                          styles.chips,
                          { opacity: selected === 'worker' ? 1 : 0.5 },
                        ]}
                      >
                        {t.auth.roleWorkerBenefits.map((benefit, i) => (
                          <Text
                            key={benefit}
                            style={[
                              styles.benefitChip,
                              styles.benefitChipWorker,
                              selected === 'worker' && styles.benefitChipActive,
                            ]}
                          >
                            {benefit}
                          </Text>
                        ))}
                      </Animated.View>
                    </View>

                    {/* Selection indicator */}
                    <Animated.View
                      style={[
                        styles.checkBadge,
                        {
                          opacity: selected === 'worker' ? 1 : 0,
                          transform: [{ scale: selected === 'worker' ? 1 : 0.5 }],
                        }] }
                    >
                      <Ionicons name="checkmark" size={16} color={Colors.light.onPrimary} />
                    </Animated.View>
                  </Pressable>
                </Animated.View>
              </Enter>

              {/* Employer Card */}
              <Enter delay={150}>
                <Animated.View
                  style={[styles.card, styles.cardEmployer]}
                >
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: selected === 'employer' }}
                    accessibilityLabel={t.auth.roleEmployer}
                    onPress={() => animateSelect('employer')}
                    style={({ pressed }) => [
                      styles.cardPressable,
                      selected === 'employer' && styles.cardSelected,
                      pressed && styles.cardPressed,
                    ]}
                    hitSlop={12}
                  >
                    <Animated.View
                      style={[
                        styles.iconTile,
                        {
                          backgroundColor: selected === 'employer'
                            ? Colors.light.warning
                            : Colors.light.card,
                        },
                      ]}
                    >
                      <Ionicons
                        name="briefcase-outline"
                        size={24}
                        color={selected === 'employer' ? Colors.light.onPrimary : Colors.light.warning}
                      />
                    </Animated.View>

                    <View style={styles.cardContent}>
                      <Text style={[
                        styles.cardTitle,
                        selected === 'employer' && styles.cardTitleSelected,
                      ]}>
                        {t.auth.roleEmployer}
                      </Text>
                      <Text style={[
                        styles.cardDesc,
                        selected === 'employer' && styles.cardDescSelected,
                      ]}>
                        {t.auth.roleEmployerDesc}
                      </Text>

                      <Animated.View
                        style={[
                          styles.chips,
                          { opacity: selected === 'employer' ? 1 : 0.5 },
                        ]}
                      >
                        {t.auth.roleEmployerBenefits.map((benefit, i) => (
                          <Text
                            key={benefit}
                            style={[
                              styles.benefitChip,
                              styles.benefitChipEmployer,
                              selected === 'employer' && styles.benefitChipActive,
                            ]}
                          >
                            {benefit}
                          </Text>
                        ))}
                      </Animated.View>
                    </View>

                    <Animated.View
                      style={[
                        styles.checkBadge,
                        {
                          opacity: selected === 'employer' ? 1 : 0,
                          transform: [{ scale: selected === 'employer' ? 1 : 0.5 }],
                        }] }
                    >
                      <Ionicons name="checkmark" size={16} color={Colors.light.onPrimary} />
                    </Animated.View>
                  </Pressable>
                </Animated.View>
              </Enter>
            </View>

            {/* ---- Action ---- */}
            <Enter delay={210} style={styles.actions}>
              <Button
                variant="primary"
                size="lg"
                label={roleLabel ? t.auth.roleContinueAs(roleLabel) : t.auth.roleContinue}
                disabled={!selected}
                onPress={() =>
                  selected && router.push({ pathname: '/profile', params: { role: selected } })
                }
              />
            </Enter>

            <Text style={styles.note}>{t.auth.roleNote}</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.light.background, // #F6F3EC
  },
  flex: { flex: 1 },
  scrollContent: {
    padding: Spacing.three + 4,
    paddingTop: Spacing.three,
    flexGrow: 1,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  // ---- Brand ----
  brandBlock: {
    marginBottom: Spacing.four,
    alignItems: 'center',
  },
  wordmark: {
    width: 104,
    height: Math.round(104 * WORD_ASPECT),
    marginBottom: Spacing.three,
  },
  heading: {
    ...TypeScale.title,
    fontFamily: Fonts.display,
    color: Colors.light.text,
    textAlign: 'center',
  },
  sub: {
    marginTop: Spacing.one,
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
  // ---- Cards Grid ----
  grid: {
    gap: Spacing.mid,
  },
  card: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    ...Elevation.card,
  },
  cardWorker: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.card,
  },
  cardEmployer: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.card,
  },
  cardPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    minHeight: 110,
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.tint,
    ...Elevation.lift,
  },
  cardPressed: {
    opacity: 0.9,
  },
  // ---- Card Content ----
  iconTile: {
    width: 52,
    height: 52,
    borderRadius: Radius.btn,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardContent: {
    flex: 1,
    gap: Spacing.one + 1,
  },
  cardTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontFamily: Fonts.display,
    color: Colors.light.text,
  },
  cardTitleSelected: {
    color: Colors.light.primaryDeep,
  },
  cardDesc: {
    fontSize: 13.5,
    lineHeight: 19,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
    maxWidth: '85%',
  },
  cardDescSelected: {
    color: Colors.light.textSecondary,
  },
  // ---- Benefit Chips ----
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.half,
  },
  benefitChip: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: Fonts.bodyBold,
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingVertical: 5,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  benefitChipWorker: {
    color: Colors.light.primaryDark,
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.primaryLight,
  },
  benefitChipEmployer: {
    color: Colors.light.warning,
    backgroundColor: Colors.light.warningSoft,
    borderColor: Colors.light.amber,
  },
  benefitChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
    color: Colors.light.onPrimary,
  },
  // ---- Check Badge ----
  checkBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.light.card,
  },
  // ---- Action ----
  actions: {
    marginTop: Spacing.four,
  },
  note: {
    marginTop: Spacing.three,
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
});