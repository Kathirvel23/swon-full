import { Ionicons } from '@expo/vector-icons';
import { activeMessages } from '@/i18n';
import { useState } from 'react';
import { Modal, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, Elevation, Fonts, Radius, Spacing, Touch, TypeScale } from '@/constants/theme';

/**
 * Multi-select field control (minimal-profile "Field of work").
 * Mirrors the area PillField look on the auth card: a labelled pill box that
 * opens a searchable modal; options toggle with a checkmark and are capped at
 * `max` (3). Selection shows as teal chips + a live count under the box.
 */

export type SelectOption = { publicId: string; name: string; categoryName?: string | null };

interface Props {
  label: string;
  note: string;
  placeholder: string;
  emptyText: string;
  /** Required only when `max` is set (the "you can pick up to N" hint). */
  maxText?: string;
  countText: (n: number) => string;
  options: SelectOption[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  /** Omit for an uncapped picker (the worker profile allows any number). */
  max?: number;
  error?: string | null;
  /** Heading for options that carry no category (only shown when grouping). */
  otherGroupLabel?: string;
}

export function MultiSelectField({
  label,
  note,
  placeholder,
  emptyText,
  maxText,
  countText,
  options,
  selected,
  onChange,
  max,
  error,
  otherGroupLabel,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const atMax = max != null && selected.size >= max;

  const needle = query.trim().toLowerCase();
  const filtered = options.filter((o) =>
    needle ? o.name.toLowerCase().includes(needle) : true,
  );

  // Group consecutive options by category (callers pass them pre-sorted), so a
  // long skill list reads as "Catering → …, Construction → …" with a heading
  // per category; uncategorised options fall under one trailing heading.
  const groups: { name: string; items: SelectOption[] }[] = [];
  for (const option of filtered) {
    const name = option.categoryName?.trim() ?? '';
    const last = groups[groups.length - 1];
    if (last && last.name === name) last.items.push(option);
    else groups.push({ name, items: [option] });
  }
  const showHeadings = groups.some((g) => g.name !== '');

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      if (max != null && next.size >= max) return;
      next.add(id);
    }
    onChange(next);
  };

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[styles.fieldBox, selected.size > 0 && styles.fieldBoxSelected]}
      >
        {selected.size === 0 ? (
          <Text style={[styles.fieldInput, styles.placeholder]}>{placeholder}</Text>
        ) : (
          <View style={styles.chips}>
            {options
              .filter((o) => selected.has(o.publicId))
              .map((o) => (
                <View key={o.publicId} style={styles.chip}>
                  <Text style={styles.chipText} numberOfLines={1}>
                    {o.name}
                  </Text>
                </View>
              ))}
          </View>
        )}
        <Ionicons name="chevron-down" size={18} color={Colors.light.textMuted} />
      </Pressable>

      {selected.size > 0 ? (
        <Text style={styles.count}>{countText(selected.size)}</Text>
      ) : (
        <Text style={styles.note}>{note}</Text>
      )}
      {atMax && maxText ? <Text style={styles.maxText}>{maxText}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
        <Pressable style={styles.backdrop} accessibilityRole="button" accessibilityLabel={activeMessages.common.cancel} onPress={() => setOpen(false)}>
          <Pressable style={styles.card} accessible={false} onPress={() => {}}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>{label}</Text>
              <Text style={styles.cardSub}>
                {maxText ? `${countText(selected.size)} · ${maxText}` : countText(selected.size)}
              </Text>
            </View>
            <TextInput
              accessibilityLabel={label}
              placeholder={activeMessages.common.search}
              placeholderTextColor={Colors.light.textMuted}
              value={query}
              onChangeText={setQuery}
              style={[styles.searchBox, styles.searchInput]}
            />
            <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
              {groups.map((group) => (
                <View key={group.name === '' ? '__uncategorised' : group.name}>
                  {showHeadings ? (
                    <Text style={styles.groupHead}>
                      {group.name === '' ? (otherGroupLabel ?? '') : group.name}
                    </Text>
                  ) : null}
                  {group.items.map((option) => {
                    const active = selected.has(option.publicId);
                    return (
                      <Pressable
                        key={option.publicId}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => toggle(option.publicId)}
                        style={[styles.row, active && styles.rowSelected]}
                      >
                        <Text style={[styles.rowText, active && styles.rowTextSelected]}>
                          {option.name}
                        </Text>
                        {active ? (
                          <Ionicons name="checkmark" size={18} color={Colors.light.primary} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
              {filtered.length === 0 ? <Text style={styles.muted}>{emptyText}</Text> : null}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={activeMessages.common.done}
              onPress={() => setOpen(false)}
              style={styles.done}
            >
              <Text style={styles.doneText}>{activeMessages.common.done}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  field: { gap: Spacing.half },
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
    borderColor: Colors.light.borderStrong,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    justifyContent: 'center',
    backgroundColor: Colors.light.background,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  fieldBoxSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.card,
  },
  fieldInput: {
    ...TypeScale.body,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.text,
    flex: 1,
  },
  placeholder: { color: Colors.light.textMuted },
  chips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    backgroundColor: Colors.light.tint,
    borderColor: Colors.light.primary,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
  },
  chipText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primaryDark,
  },
  note: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  count: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primary,
  },
  maxText: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.primaryDark,
  },
  error: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    color: Colors.light.danger,
  },
  backdrop: {
    flex: 1,
    backgroundColor: Colors.light.scrim,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    backgroundColor: Colors.light.card,
    borderRadius: Radius.xl,
    padding: Spacing.three,
    maxHeight: '75%',
    gap: Spacing.two,
    ...Elevation.pop,
  },
  cardHead: { gap: 2 },
  cardTitle: {
    fontFamily: Fonts.display,
    fontSize: 18,
    lineHeight: 24,
    color: Colors.light.text,
  },
  cardSub: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
  },
  searchBox: {
    minHeight: Touch.min,
    borderWidth: 1.5,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.light.background,
  },
  searchInput: {
    color: Colors.light.text,
    ...TypeScale.body,
    fontFamily: Fonts.bodyBold,
  },
  scroll: { maxHeight: 200 },
  groupHead: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyExtra,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Colors.light.textMuted,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.half,
    paddingHorizontal: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
  },
  rowSelected: { backgroundColor: Colors.light.tint },
  rowText: {
    ...TypeScale.body,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
    flexShrink: 1,
  },
  rowTextSelected: { fontFamily: Fonts.bodyExtra, color: Colors.light.primaryDark },
  muted: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.textMuted,
    paddingVertical: Spacing.one,
  },
  done: {
    alignSelf: 'flex-end',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
  doneText: {
    ...TypeScale.body,
    fontFamily: Fonts.bodyExtra,
    color: Colors.light.primary,
  },
});