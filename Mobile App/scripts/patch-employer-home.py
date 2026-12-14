import io

f = 'src/app/employer/index.tsx'
s = io.open(f, encoding='utf-8').read()

s = s.replace("import { useState } from 'react';", "import { useEffect, useRef, useState } from 'react';", 1)
s = s.replace("import { SectionHeading } from '@/components/patterns';",
              "import { GuideTour } from '@/components/guideTour';\nimport { SectionHeading } from '@/components/patterns';", 1)
s = s.replace("import { rupees } from '@/lib/format';",
              "import { rupees } from '@/lib/format';\nimport { hasSeenGuide, markGuideSeen } from '@/lib/guide';", 1)
s = s.replace("  useT();\n", "  const { t } = useT();\n", 1)

old = "  const orgName = me.data?.org?.orgName;\n  const pct = me.data?.org?.completenessPct ?? 0;\n"
new = old + """
  // ---- hirer verification: details, then MSME, then KYC (100 = both verified)
  const kycCheck = verification.data?.checks.find((c) => c.kind === 'KYC');
  const msmeCheck = verification.data?.checks.find((c) => c.kind === 'MSME');
  const detailsDone = Boolean(
    me.data?.org?.orgName && me.data?.org?.contactName && me.data?.org?.city && me.data?.org?.area,
  );
  const checkLabel = (state?: string) =>
    state === 'VERIFIED'
      ? t.hirer.done
      : state === 'SUBMITTED' || state === 'UNDER_REVIEW'
        ? t.hirer.inReview
        : state === 'REJECTED'
          ? t.hirer.rejected
          : t.hirer.pending;

  // ---- first-run guide ("this is your hiring desk, ...") -------------------
  const headerRef = useRef<View>(null);
  const workforceRef = useRef<View>(null);
  const verifyRef = useRef<View>(null);
  const quickRef = useRef<View>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    void hasSeenGuide('employer').then((seen) => {
      if (!alive || seen) return;
      // let the skeletons settle so the spotlight lands on real content
      setTimeout(() => {
        if (alive) setGuideOpen(true);
      }, 700);
    });
    return () => {
      alive = false;
    };
  }, []);

  const guideSteps = [
    { target: headerRef, title: t.guide.employerHomeTitle, body: t.guide.employerHomeBody },
    { target: workforceRef, title: t.guide.employerWorkforceTitle, body: t.guide.employerWorkforceBody },
    { target: verifyRef, title: t.guide.employerVerifyTitle, body: t.guide.employerVerifyBody },
    { target: quickRef, title: t.guide.employerQuickTitle, body: t.guide.employerQuickBody },
  ];

  const closeGuide = () => {
    setGuideOpen(false);
    void markGuideSeen('employer');
  };
"""
assert old in s
s = s.replace(old, new, 1)

old_badge = """                  {me.data ? (
                    <VerificationBadge
                      state={canHire ? 'verified' : 'pending'}
                      label={canHire ? en.verify.verifiedHirer : en.verify.pending}
                      onPress={() => router.push('/employer/verify')}
                    />
                  ) : null}
"""
assert old_badge in s
s = s.replace(old_badge, "", 1)
s = s.replace("import { VerificationBadge } from '@/components/verification-badge';\n", "", 1)
s = s.replace("          <View style={s.headerWrap}>", "          <View ref={headerRef} style={s.headerWrap}>", 1)
s = s.replace("            <View style={s.heroCard}>\n              <LinearGradient",
              "            <View ref={workforceRef} style={s.heroCard}>\n              <LinearGradient", 1)
s = s.replace("          <View style={s.quickHire}>", "          <View ref={quickRef} style={s.quickHire}>", 1)

anchor = "          {summary.isError ? ("
card = """          {/* ---------- hirer profile: details, MSME, KYC ---------- */}
          <View ref={verifyRef} style={s.verifyCard}>
            <View style={s.verifyTop}>
              <View style={s.verifyIcon}>
                <Ionicons
                  name={pct >= 100 ? 'shield-checkmark' : 'shield-checkmark-outline'}
                  size={18}
                  color={DASH.accentInk}
                />
              </View>
              <View style={s.verifyCopy}>
                <Text style={s.verifyKicker}>{t.hirer.cardTitle}</Text>
                <Text style={s.verifySub}>
                  {pct >= 100 ? t.hirer.fullyVerified : t.hirer.cardSub(pct)}
                </Text>
              </View>
              <Text style={s.verifyPct}>{`${pct}%`}</Text>
            </View>

            <View style={s.verifyTrack}>
              <View style={[s.verifyFill, { width: `${pct}%` as `${number}%` }]} />
            </View>

            {[
              {
                key: 'details',
                icon: 'person-circle-outline' as const,
                label: t.hirer.stepDetails,
                sub: t.hirer.stepDetailsSub,
                state: detailsDone ? t.hirer.done : t.hirer.pending,
                ok: detailsDone,
              },
              {
                key: 'msme',
                icon: 'document-text-outline' as const,
                label: t.hirer.stepMsme,
                sub: t.hirer.stepMsmeSub,
                state: checkLabel(msmeCheck?.status),
                ok: msmeCheck?.status === 'VERIFIED',
              },
              {
                key: 'kyc',
                icon: 'id-card-outline' as const,
                label: t.hirer.stepKyc,
                sub: t.hirer.stepKycSub,
                state: checkLabel(kycCheck?.status),
                ok: kycCheck?.status === 'VERIFIED',
              },
            ].map((step) => (
              <View key={step.key} style={s.verifyRow}>
                {step.ok ? (
                  <Ionicons name="checkmark-circle" size={16} color={DASH.accentInk} />
                ) : (
                  <Ionicons name={step.icon} size={16} color={DASH.muted} />
                )}
                <View style={s.verifyRowCopy}>
                  <Text style={s.verifyRowLabel}>{step.label}</Text>
                  <Text numberOfLines={1} style={s.verifyRowSub}>
                    {step.sub}
                  </Text>
                </View>
                <Text style={[s.verifyState, step.ok && s.verifyStateOk]}>{step.state}</Text>
              </View>
            ))}

            <Text style={s.verifyNote}>{t.hirer.cardNote}</Text>
            <Button
              label={pct >= 100 ? t.hirer.ctaDone : t.hirer.cta}
              variant="outline"
              size="md"
              onPress={() => router.push('/employer/verify')}
            />
          </View>

"""
assert anchor in s
s = s.replace(anchor, card + anchor, 1)

old_tab = '      <TabBar role="host" active="home" />\n'
new_tab = old_tab + """      {guideOpen ? (
        <GuideTour
          steps={guideSteps}
          stepLabel={en.guide.stepLabel}
          nextLabel={en.guide.next}
          skipLabel={en.guide.skip}
          doneLabel={en.guide.done}
          onClose={closeGuide}
        />
      ) : null}
"""
assert old_tab in s
s = s.replace(old_tab, new_tab, 1)

styles_anchor = "  /* ---------- Workforce Today ---------- */"
styles = """  /* ---------- hirer profile card ---------- */
  verifyCard: {
    backgroundColor: DASH.card,
    borderRadius: Radius.lg,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: DASH.mintBorder,
    ...Elevation.card,
  },
  verifyTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  verifyIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DASH.mint,
  },
  verifyCopy: { flex: 1, gap: 2 },
  verifyKicker: {
    ...TypeScale.caption,
    fontFamily: Fonts.bodyBold,
    letterSpacing: 0.4,
    color: DASH.muted,
  },
  verifySub: { ...TypeScale.body, fontFamily: Fonts.bodySemi, color: DASH.ink },
  verifyPct: { ...TypeScale.section, fontFamily: Fonts.bodyBold, color: DASH.accentInk },
  verifyTrack: {
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: '#EDF3F4',
    overflow: 'hidden',
  },
  verifyFill: { height: 6, borderRadius: Radius.pill, backgroundColor: DASH.accentInk },
  verifyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  verifyRowCopy: { flex: 1, gap: 1 },
  verifyRowLabel: { ...TypeScale.bodySm, fontFamily: Fonts.bodySemi, color: DASH.ink },
  verifyRowSub: { ...TypeScale.caption, fontFamily: Fonts.body, color: DASH.muted },
  verifyState: { ...TypeScale.caption, fontFamily: Fonts.bodySemi, color: DASH.muted },
  verifyStateOk: { color: DASH.accentInk },
  verifyNote: { ...TypeScale.caption, fontFamily: Fonts.body, color: DASH.muted },

"""
assert styles_anchor in s
s = s.replace(styles_anchor, styles + styles_anchor, 1)

io.open(f, 'w', encoding='utf-8').write(s)
print('employer home patched, lines:', s.count('\n') + 1)
