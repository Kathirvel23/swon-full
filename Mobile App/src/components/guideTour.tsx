import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Elevation, Radius, Spacing, Type } from '@/constants/theme';

export type GuideStep = {
  /** The element to spotlight. Leave out for a full-dim card (e.g. a summary). */
  target?: React.RefObject<View | null>;
  title: string;
  body: string;
};

type Rect = { x: number; y: number; width: number; height: number };

const DIM = 'rgba(10, 22, 45, 0.74)';
const PAD = 6;

/**
 * First-run walkthrough ("guide system").
 *
 * A dim layer with a hole over one real element, one card of plain English, and
 * two ways out: Next, or Skip (which ends the whole tour, immediately).
 *
 * Deliberately dumb and robust: it measures the target with `measureInWindow`
 * each time the step changes, and if the element is missing (skeleton still
 * loading, conditionally hidden) it shows the card without a hole instead of
 * pointing at the wrong place. Nothing underneath is blocked from re-rendering,
 * and the tour can never trap the user — Skip is always on screen.
 */
export function GuideTour({
  steps,
  stepLabel,
  nextLabel,
  skipLabel,
  doneLabel,
  onClose,
}: {
  steps: GuideStep[];
  /** "1 of 4" — passed in so the copy stays in the i18n layer. */
  stepLabel: (index: number, total: number) => string;
  nextLabel: string;
  skipLabel: string;
  doneLabel: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  // Re-measure on every step change; 80ms lets a skeleton finish its swap.
  useEffect(() => {
    const timer = setTimeout(() => {
      const node = steps[index]?.target?.current;
      if (!node) {
        setRect(null);
        return;
      }
      try {
        node.measureInWindow((x, y, width, height) => {
          if (width > 0 && height > 0) setRect({ x, y, width, height });
          else setRect(null);
        });
      } catch {
        setRect(null);
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [index, steps]);

  if (steps.length === 0) return null;

  const total = steps.length;
  const step = steps[index];
  const last = index === total - 1;
  const hole = rect
    ? {
        left: Math.max(0, rect.x - PAD),
        top: Math.max(0, rect.y - PAD),
        width: rect.width + PAD * 2,
        height: rect.height + PAD * 2,
      }
    : null;

  const advance = () => {
    if (last) onClose();
    else setIndex((i) => i + 1);
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      {hole ? (
        <>
          <View style={[s.shade, { top: 0, left: 0, right: 0, height: hole.top }]} />
          <View style={[s.shade, { top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }]} />
          <View
            style={[s.shade, { top: hole.top, left: 0, width: hole.left, height: hole.height }]}
          />
          <View
            style={[
              s.shade,
              { top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height },
            ]}
          />
          <View pointerEvents="none" style={[s.ring, hole]} />
        </>
      ) : (
        <View style={[s.shade, StyleSheet.absoluteFill]} />
      )}

      <View style={s.card}>
        <Text style={s.counter}>{stepLabel(index + 1, total)}</Text>
        <Text style={s.title}>{step.title}</Text>
        <Text style={s.body}>{step.body}</Text>

        <View style={s.actions}>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
            <Text style={s.skip}>{skipLabel}</Text>
          </Pressable>
          <Pressable onPress={advance} style={s.nextBtn} accessibilityRole="button">
            <Text style={s.nextText}>{last ? doneLabel : nextLabel}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  shade: { position: 'absolute', backgroundColor: DIM },
  ring: {
    position: 'absolute',
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Colors.light.accentSoft,
  },
  card: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: 96,
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    ...Elevation.lift,
  },
  counter: { ...Type.caption, color: Colors.light.textMuted },
  title: { ...Type.section, color: Colors.light.text, marginTop: Spacing.one },
  body: { ...Type.body, color: Colors.light.textMuted, marginTop: Spacing.one },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.three,
  },
  skip: { ...Type.bodyStrong, color: Colors.light.textMuted, paddingVertical: Spacing.two },
  nextBtn: {
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.btn,
    paddingVertical: Spacing.two + 2,
    paddingHorizontal: Spacing.four,
  },
  nextText: { ...Type.button, color: Colors.light.onPrimary },
});
