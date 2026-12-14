import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { errorMessage } from '@/api/client';
import { authApi, type OrgPatch } from '@/api/auth';
import { Button, Screen } from '@/components/screen';
import { Chip, TextField } from '@/components/ui';
import { Border, Colors, Fonts, Radius, Spacing, TypeScale } from '@/constants/theme';
import { activeMessages as en, useT } from '@/i18n';

/**
 * Business profile — everything that used to be an inline form inside "Me".
 *
 * The profile tab was carrying the whole employer form (seven fields, five
 * type chips, a scrolling area picker), which made the screen read as one long
 * admin page. It now lives one tap away: the Me tab keeps a small business
 * card next to the trust score and this screen owns the form.
 *
 * PATCH /me/org is unchanged, so the validation and the server contract are
 * exactly as they were.
 */

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const ORG_TYPES: NonNullable<OrgPatch['orgType']>[] = ['INDIVIDUAL', 'FIRM', 'COMPANY', 'GOVT', 'NGO'];

export default function BusinessProfileScreen() {
  const { t } = useT();
  const router = useRouter();
  const queryClient = useQueryClient();

  const me = useQuery({ queryKey: ['me'], queryFn: authApi.me, retry: 1 });
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: authApi.catalog, retry: 1 });

  const [orgName, setOrgName] = useState<string | null>(null);
  const [orgType, setOrgType] = useState<NonNullable<OrgPatch['orgType']> | null>(null);
  const [contactName, setContactName] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [addressLine, setAddressLine] = useState<string | null>(null);
  const [panRef, setPanRef] = useState('');
  const [areaId, setAreaId] = useState<string | null>(null);
  const [areaSearch, setAreaSearch] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const org = me.data?.org;
  const orgNameValue = orgName ?? org?.orgName ?? '';
  const orgTypeValue = orgType ?? org?.orgType ?? 'FIRM';
  const contactValue = contactName ?? org?.contactName ?? '';
  const cityValue = city ?? org?.city ?? '';
  const addressValue = addressLine ?? org?.addressLine ?? '';
  const areaIdValue = areaId ?? org?.area?.publicId ?? null;

  const areas = (catalog.data?.areas ?? []).filter((area) => {
    const needle = areaSearch.trim().toLowerCase();
    if (!needle) return true;
    return `${area.city} ${area.name}`.toLowerCase().includes(needle);
  });

  const save = async () => {
    setError(null);
    setSavedNote(null);
    if (panRef && !PAN_RE.test(panRef)) {
      setError(en.auth.panInvalid);
      return;
    }
    if (!areaIdValue) {
      setError(en.auth.areaRequired);
      return;
    }
    setBusy(true);
    try {
      await authApi.patchOrg({
        orgName: orgNameValue.trim(),
        orgType: orgTypeValue,
        contactName: contactValue.trim(),
        city: cityValue.trim(),
        addressLine: addressValue.trim(),
        areaId: areaIdValue,
        panRef: panRef ? panRef : null,
      });
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      setSavedNote(en.auth.saved);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={en.auth.profileEmployerTitle}>
      <View style={s.body}>
        <Text style={s.help}>{en.profileUi.businessHelp}</Text>

        <TextField
          label={en.auth.orgName}
          value={orgNameValue}
          onChangeText={setOrgName}
          autoCapitalize="sentences"
        />

        <View style={s.fieldGroup}>
          <Text style={s.label}>{en.auth.orgType}</Text>
          <View style={s.chips}>
            {ORG_TYPES.map((type) => (
              <Chip
                key={type}
                label={type}
                selected={orgTypeValue === type}
                onPress={() => setOrgType(type)}
              />
            ))}
          </View>
        </View>

        <TextField
          label={en.auth.contactName}
          value={contactValue}
          onChangeText={setContactName}
          autoCapitalize="sentences"
        />

        <TextField label={en.auth.city} value={cityValue} onChangeText={setCity} autoCapitalize="sentences" />

        <TextField
          label={en.auth.address}
          value={addressValue}
          onChangeText={setAddressLine}
          autoCapitalize="sentences"
        />

        <TextField
          label={en.auth.panRef}
          value={panRef}
          onChangeText={(text) => setPanRef(text.toUpperCase())}
          maxLength={10}
          autoCapitalize="characters"
          placeholder="ABCDE1234F"
        />

        <View style={s.fieldGroup}>
          <TextField
            label={en.auth.areaPick}
            value={areaSearch}
            onChangeText={setAreaSearch}
            placeholder={en.auth.areaSearch}
          />
          <View style={s.areaBox}>
            <ScrollView style={s.areaScroll} contentContainerStyle={s.areaScrollInner}>
              <View style={s.chips}>
                {areas.map((area) => (
                  <Chip
                    key={area.publicId}
                    label={`${area.city} · ${area.name}`}
                    selected={areaIdValue === area.publicId}
                    onPress={() => setAreaId(area.publicId)}
                  />
                ))}
              </View>
            </ScrollView>
          </View>
        </View>

        {error ? (
          <View style={s.alert} accessibilityRole="alert">
            <Text style={s.alertText}>{error}</Text>
          </View>
        ) : null}
        {savedNote ? (
          <View style={s.noteOk}>
            <Ionicons name="checkmark-circle" size={16} color={Colors.light.success} />
            <Text style={s.saved}>{savedNote}</Text>
          </View>
        ) : null}

        <Button
          label={busy ? en.auth.saving : en.auth.save}
          variant="primary"
          disabled={busy}
          loading={busy}
          onPress={() => void save()}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.profileUi.rowVerification}
          onPress={() => router.push('/employer/verify')}
          style={({ pressed }) => [s.verifyRow, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="shield-checkmark-outline" size={18} color={Colors.light.primary} />
          <View style={s.verifyCopy}>
            <Text style={s.verifyTitle}>{t.profileUi.rowVerification}</Text>
            <Text style={s.verifySub}>{t.profileUi.rowVerificationSub}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.light.textMuted} />
        </Pressable>

        <Button label={en.common.back} variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  body: {
    gap: Spacing.three,
  },
  help: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    ...TypeScale.label,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  areaBox: {
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.background,
    padding: Spacing.two,
  },
  areaScroll: {
    maxHeight: 180,
  },
  areaScrollInner: {
    paddingVertical: Spacing.one,
  },
  alert: {
    backgroundColor: Colors.light.dangerSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.three,
  },
  alertText: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.danger,
  },
  noteOk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.light.successSoft,
    borderRadius: Radius.md,
    paddingVertical: Spacing.mid,
    paddingHorizontal: Spacing.three,
  },
  saved: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.success,
    flexShrink: 1,
  },
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: Border.thin,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  verifyCopy: {
    flex: 1,
    gap: 2,
  },
  verifyTitle: {
    ...TypeScale.body,
    fontFamily: Fonts.bodySemi,
    color: Colors.light.text,
  },
  verifySub: {
    ...TypeScale.bodySm,
    fontFamily: Fonts.body,
    color: Colors.light.textMuted,
  },
});
