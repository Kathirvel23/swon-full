# SWON Login / Get Started — Current-State Forensic Audit

**Date:** 2026-10-21 · **Mode:** read-only inspection (no source, asset, config, or dependency changes; no OTP sent; no APK built)
**Report basis tags:** `[CODE]` = verified from source · `[RENDER-INFO]` = verified against the running dev server over HTTP (no raster screenshot exists) · `[INFERRED]` = derived, not directly observed · `[UNKNOWN]` = needs further investigation.

## A. Executive summary

1. The login screen is **already a premium two-zone layout matching the reference's bones**: a full-bleed photo band with a gradient fade into a warm-cream lower half, dark-green accents, a white card with `+91` phone field and a dark forest-green "Continue" button. It was redesigned in the recent pass and uses theme tokens throughout (`[CODE]`).
2. **One visible defect:** the "Continue →" arrow is **mojibake in the source** (`label={"… →"}` is stored as double-encoded bytes — zero U+2192 characters exist in `login.tsx`; 6 U+00E2 artifacts). The button currently renders **"Continue â†'"** in every language. Same class of corruption exists in 5 comment lines (cosmetic). `[CODE]`
3. There is **no Terms/Privacy link behavior** — the legal sentence is plain, non-interactive text. `[CODE]`
4. Country code is a **static `+91` prefix**, not a selector; input normalization tolerates pasted `+91`. `[CODE]`
5. No screenshot artifact exists in the repo and no device/emulator is attached; the report is **based on source-code inspection**. A live, interactive web render was verified reachable at `http://localhost:8081/login` (HTTP 200; SSR shell identical across routes — actual DOM paints client-side), so a human can eyeball it in a browser, but **no visual inspection of a rendered frame was performed by the auditor**. `[RENDER-INFO]`
6. Behavior (MSG91 widget OTP → backend token exchange, or simulated backend OTP in dev, session establishment, role routing) isцентralised and stable; a redesign can safely be **presentation-layer only**. `[CODE]`

## B. Exact route and source files

All paths relative to repo root `C:\Users\kathi\WorkBridge`.

| File | Role | Key lines |
|---|---|---|
| `Mobile App/src/app/(auth)/login.tsx` | **The screen** (route `/login`) | full file 1–410; bg/gradient 162–176; wordmark 191–196; hero 199–219; card 222–284; form逻辑 53–160; styles 293–409 |
| `Mobile App/src/app/(auth)/_layout.tsx` | Auth stack — `headerShown: false` | 1–6 |
| `Mobile App/src/app/_layout.tsx` | Root: fonts (incl. Tamil/Devanagari), providers, `StatusBar style="auto"`, `ReadyGate` i18n gate | 47–80 |
| `Mobile App/src/app/index.tsx` | Entry router: no token → `router.replace('/login')`; 401 → clear + `/login`; transient error → retry UI with ghost "Sign in" | 55–80, 99–116 |
| `Mobile App/src/components/screen.tsx` | `Button` (variants/sizes/loading) + shared chrome | Button 136–229; button styles 324–355; light header 236–263 |
| `Mobile App/src/components/motion.tsx` | `Enter` fade-up (reduced-motion aware) | 105–131 |
| `Mobile App/src/constants/theme.ts` | All tokens used by the screen | light palette 21–111; Fonts 209–229; Spacing 231–241; Radius 244; TypeScale 246–258; Elevation 265–319 |
| `Mobile App/src/i18n/strings.ts` (EN) | `auth` keys used on this screen | 101–118 |
| `Mobile App/src/i18n/ta.ts` / `hi.ts` | Tamil / Hindi equivalents | ta 93–113 · hi 103–119 |
| `Mobile App/src/i18n/index.tsx`, `active.ts`, `localeFont.ts` | `useT()`, `activeMessages` proxy,Indic font family map | (referenced; parity- and glyph-tested) |
| `Mobile App/src/api/client.ts` | `AppError`, `errorMessage`, `api` transport | 23, 200–204 |
| `Mobile App/src/api/auth.ts` | `authApi.requestOtp / verifyMsg91` + types | 135–151 |
| `Mobile App/src/lib/msg91.ts` | MSG91 SDK wrapper — SDK loads **native-only, lazily** (web/SSR guard added 2026-10-21) | 13–33, 60–64 |
| `Mobile App/src/lib/authFlow.ts` | `establishSession` (token pair + account into zustand) and `routeAfterLogin` | 17–37 |
| `Mobile App/src/config/env.ts` | `isMsg91Configured`, widget creds (public) | 23–41 |
| `Mobile App/src/app/(auth)/otp.tsx` | Next screen; consumes `phone`, `reqId`‖`challengeId`, `cooldownSec`, `len`, `devCode` params | 70–72, 136–144, 186–209 |

**Bundle-level note** `[CODE]`: `Mobile App/babel-plugins/locale-text.js` rewrites `Text`/`TextInput` imports from `react-native` → `@/components/LocaleText` at bundle time (node_modules excluded; proven by `Mobile App/scripts/babel-smoke.cjs`). So every `Text`/`TextInput` in `login.tsx` renders locale-aware fonts (Tamil/Devanagari) in the bundle even though the source imports say `react-native`. `tsc` sees `react-native` types; Metro/Jest see `LocaleText`.

## C. Current screen layout, top to bottom (configured values — not measured pixels)

Rendering order (`login.tsx` 162–290), all values from styles 293–409 and tokens:

1. **Root** — `flex:1`, bg `#F7F4EA`. `[CODE]`
2. **Background photo** — `Login_BG.jpeg` full-bleed `absoluteFill`, `contentFit="cover"`, `alt=""` (decorative, no image grab). Renders behind the status bar (SafeArea only wraps content). `[CODE]`
3. **Gradient veil** — `LinearGradient` absoluteFill, colors `[transparent cream ×2, #F7F4EA]`, locations `[0, 0.28, 0.52]`, `pointerEvents="none"` — the top 52% shows the photo fading into solid cream. `[CODE]`
4. **SafeArea** — edges `top`+`bottom`; content starts below the clock/notch. Status bar: expo `StatusBar style="auto"` (dark iconson cream canvas; over the photo top the effective look on Android depends on the photo's upper region — `[UNKNOWN]` until a device spot-check). `[CODE]`
5. **Wordmark** — `assets/brand/swon-wordmark.png` (1119×323 source), rendered `contain` at **104 × 30 dp**(width `104`, height `104·323/1119 ≈ 30`), `marginTop: 16`, left-aligned. Alt = `t.common.appName`. `[CODE]`
6. **Hero gap** — `flexGrow:1, minHeight:120` spacer: pushes the headline down into the artwork's pale zone; flexes on tall screens. `[CODE]`
7. **Headline** (inside `Enter` FadeInDown 320 ms) — `t.auth.heroHeadline` split on `\n`: line 1 "Work Today." (ink `#17251D`), line 2 accent (`#103B2B`→ rendered with class `headlineAccent` = `#174D38`). Bricolage Grotesque 800, **28/34**, letterSpacing −0.4, cream text-shadow (0,1,12, rgba(246,243,236,.92)). Both lines `accessibilityRole="header"`, `maxFontSizeMultiplier 1.2`. `[CODE]`
8. **Subline** — "Connecting skilled people with real opportunities." Manrope 400 **14.5/21**, `#637067`, marginTop 8, maxWidth 320, same text-shadow, scale cap 1.3. `[CODE]`
9. **Card** — white `#FFFFFF`, radius 24 (`Radius.xl`), padding 24, gap 16, `Elevation.card` (hairline soft shadow; web `0 1px 3px rgba(16,32,30,.10)`)。 Content, in order:
   - **Card title** — "Enter your mobile number", Bricolage 800 **21/26**, ink, header role.
   - **Lead** — "We'll send a verification code (OTP)." — Manrope **14/20** muted (`TypeScale.bodySm`).
   - **Phone field** — row box: minHeight **58**, border **1.5** `#DEDCCF`, radius 14, paddingHorizontal 16, bg cream `#F7F4EA`; static `+91` prefix (Manrope 800 17/22 muted, gap 8); `TextInput` Manrope 800 **18/24**, `keyboardType="phone-pad"`, `maxLength 10`, placeholder "10-digit mobile" (muted), selection color `#174D38`, `autoComplete="tel"`, iOS `textContentType="telephoneNumber"`, `returnKeyType="done"` (submits), editable except while sending. **Focus:** border `#174D38`, bg white; **error:** border `#B43B36`, bg `#F6E3E1`. Focus scrolls the view to the bottom (`scrollToEnd`)。
   - **Form error row** (conditional) — 15px Ionicons `alert-circle` in `#B43B36` + Manrope 600 **13/18** danger text; `accessibilityRole="alert"`, liveRegion polite.
   - **Primary button** — shared `Button variant="primary" size="lg"`: minHeight **56**, radius 14, bg `#174D38` + `Elevation.btn` (green lift shadow), label Manrope 800 **18**, white, "Continue →" (arrow currently **mojibake**, see A.2). While sending: ActivityIndicator replaces label glyph and the button is disabled (state `disabled/busy`).
   - **Legal** — "By continuing, you agree to our Terms of Service and Privacy Policy." Manrope 400 **12/17**, centered, muted; **not** tappable, no link styling, no href. Scale cap 1.4.
10. **Scroll/padding** — ScrollView `flexGrow:1`, paddingHorizontal 24, paddingBottom 24; `keyboardShouldPersistTaps="handled"`, iOS interactive dismiss + Android on-drag, `automaticallyAdjustKeyboardInsets`. Keyboard: iOS `KeyboardAvoidingView padding`; Android relies on `app.json` `softwareKeyboardLayoutMode: "resize"`. Content column `maxWidth: 800` centered (tablet/web), otherwise fluid.
11. **Home-indicator clearance** — SafeArea `bottom` edge + 24 bottom padding (button sits ≥ 24 + inset). `[CODE]` (configured)

Element sizes are **fixed** where numeric (wordmark 104×30, field 58 minHeight, button 56 minHeight), **flexible** elsewhere (hero gap, card width, subline wrap). Text blocks wrap automatically (no `numberOfLines` clamps on this screen).

## D. Component and asset inventory

**Shared components consumed:** `Button` (screen.tsx 136–229), `Enter` (motion.tsx 105–131), `PhoneField` (local, login.tsx 72–109), `SafeAreaView` (safe-area-context), `LinearGradient`, expo `Image`. No `Screen`/`Card` shell on this screen (it paints its own full-bleed bg). No logo component — wordmark loaded directly (also used by `brandLogo.tsx`, `(auth)/role.tsx`, `(auth)/otp.tsx` light variant, `SplashScreen.tsx`).

**Assets:**

| Asset | Path | Dims (header-parsed) | Use on login | Notes |
|---|---|---|---|---|
| Login BG photo | `Mobile App/assets/images/Login_BG.jpeg` | **900×1600** (9:16) | full-bleed cover fallback band + gradient fade | JPEG (no alpha); already a worker-context photo `[CODE]`·dims parsed `[CODE]`·crop quality `[UNKNOWN]` |
| Wordmark (dark ink) | `Mobile App/assets/brand/swon-wordmark.png` | 1119×323 | logo, 104×30, on cream | PNG |
| Wordmark light variant | `Mobile App/assets/brand/swon-wordmark-light.png` | 1119×323 | **not used on login** (otp/splash) | exists as alternative |
| App icon (square) | `Mobile App/assets/brand/swon-icon-dark.png` | 528×528 | not used on login | |
| Logo glow | `Mobile App/assets/images/logo-glow.png` | 604×604 | not used on login | decorative candidate |
| Fonts | bundled via `@expo-google-fonts/*` loaded in `src/app/_layout.tsx` 51–62 | — | Bricolage Grotesque 600/800; Manrope 400/600/700/800; Noto Sans Tamil 500/700; Noto Sans Devanagari 500/700 | Indic coverage proven by `Mobile App/scripts/verify-glyphs.js` |

No worker-photograph swap asset exists beyond `Login_BG.jpeg`; job-category photos live under `assets/images/jobs/` (cleaning、construction…) and are used elsewhere as category imagery.

## E. Current theme and typography values (all from `theme.ts`)

- Colors (light): background `#F7F4EA`, card `#FFFFFF`, ink `#17251D`, muted `#637067`, border `#DEDCCF`, primary `#174D38`, deep `#103B2B`, danger `#B43B36`, dangerSoft `#F6E3E1`, disabledBg `#C9CFC7`.
- Type: display = BricolageGrotesque_800ExtraBold; body family Manrope (400/600/700/800); Indic: NotoSansTamil + NotoSansDevanagari (500/700) selected per locale by `src/i18n/localeFont.ts` through the bundle-level LocaleText rewrite.
- Space: 2/4/8/12/16/24/32/64; Radius: 8/12/14/18/24/30; Touch min 48; MaxContentWidth 800.
- Screen-specific type sizes (configured): headline 28/34 (cap ×1.2), subline 14.5/21 (×1.3), card title 21/26 (×1.2), lead 14/20 (×1.3), prefix 17/22, input 18/24, msg 13/18, legal 12/17 (×1.4).

## F. Login behavior and API flow `[CODE]`

1. **Arrival:** `index.tsx` — no stored token → `replace('/login')`; stored token + `/me` 401 → `clearSession()` then `/login`; transient error → retry card with ghost "Sign in" entry.
2. **Initial state:** empty phone, no error, `sending=false`, formError none.
3. **Input:** every change passes through `normalizePhone` (non-digits stripped; leading `91` > 10 digits stripped; hard cap 10). Validation on submit via react-hook-form `validate` → Zod `/^[6-9][0-9]{9}$/`, failure message `t.auth.invalidPhone`. No submit-as-you-type; blur triggers RHF blur handling only.
4. **Country code:** fixed `+91` prefix text (non-interactive); pasted `+91…` numbers are accepted via normalization. No selector exists.
5. **Button:** disabled only while `sending`; no client-side "enabled only when 10 digits" gate — pressing early surfaces the inline Zod message. Tap → `handleSubmit(onSubmit)`; `onSubmitEditing` (Done key) does the same; focus scrolls the card above the keyboard.
6. **On submit:** `formError=null`, `sending=true` (spinner + disabled; double-tap safe `sending` guard + `disabled` + field `editable={false}`).
7. **Production path (MSG91 configured — it is, in the current env):** `sendOtpViaMsg91(phone10)` →
   - widget replies `verified` (invisible/one-tap) → `authApi.verifyMsg91(accessToken)` → `establishSession(tokenPair)` → `routeAfterLogin` → `/role` (new/no-role) or `/worker`/`/employer`.
   - else OTP sent → `router.push({ pathname:'/otp', params:{ phone, reqId, cooldownSec:'30', len:'4' } })`.
8. **Dev/simulated path (not configured):** `authApi.requestOtp('+91XXXXXXXXXX')` → `POST /auth/otp/request` → `challengeId` (+ `devCode` in dev) → `/otp` params `{ phone, challengeId, cooldownSec, devCode? }`.
9. **Failure (any path):** `sending=false`; `formError = errorMessage(error)` (AppError carries server copy; else "Something went wrong. Please try again.") → inline alert row. Nothing navigates on failure.
10. **Web note (current working tree):** the MSG91 wrapper is native-gated; on web the submit throws `AppError("OTP verification runs in the mobile app only.")`, shown in the inline alert row. `[CODE]` (added 2026-10-21 to unblock web SSR)
11. **Consent:** the legal sentence is displayed but is **not** a checkbox/consent gate and its Terms/Privacy words are not links. `[CODE]`
12. **Accessibility present:** field `accessibilityLabel/Hint`; error rows = alert + polite live region with alert icon; headline/card header roles; button role/label/state (`disabled`, `busy`); wordmark `alt`; `Enter` honors reduced-motion.

**No OTP was requested and no auth network call was made during this audit** — the only requests were unauthenticated static GETs of `http://localhost:8081/*` to verify the server.

## G. Screenshot / preview evidence

- **No screenshot exists in the repo.** `audit-output/` contains markdown only (no image files). No emulator/device is attached; `adb` cannot run here. **The report is based on source-code inspection — no rendered frame was visually inspected.**
- `[RENDER-INFO]` Expo web dev server is reachable: `GET /login` → HTTP 200 (69,621 bytes; identical size across `/`, `/jobs`, `/design-kit`…). The SSR HTML contains **no route content markers** ("Work Today", "By continuing", etc. absent) — the root `ReadyGate` suppresses the tree until the language is read client-side, so SSR returns a bootstrapping shell and the visible DOM paints after hydration. Conclusion: the route **renders without crashing** (the pre-fix web build 500'd), but HTTP checks alone do not confirm visuals.
- **Practical preview path (no new deps, no APK):** open `http://localhost:8081/login` in a desktop browser on this machine and set a ~390×844 viewport — the web build renders the same React tree. For pixel-true mobile rendering, an Android emulator + `npx expo start` is required but none is attached.
- No personal data is involved in any produced artifact (no screenshots were captured).

## H. Current ↔ target comparison

Labels: KEEP · RESTYLE · REPOSITION · REPLACE ASSET · ADD · REMOVE · INVESTIGATE

| Element | Current (verified) | Target reference | Required change | Evidence |
|---|---|---|---|---|
| Overall layout | Two-zone: photo band → cream form column, single white card | Premium forest-green + cream, controlled spacing | **KEEP** structure; tune proportions only if reference demands | login.tsx 162–284 |
| Background | Full-bleed 9:16 photo + cream gradient fade at 52% | Warm cream, photo present up top | **KEEP**; possibly RESTYLE gradient stops | 165–175 |
| Brand/logo | Wordmark PNG 104×30, top-left | "Large SWON wordmark" | **INVESTIGATE** — increase size? position center? needs sizing decision | 307–312 |
| Headline | "Work Today. / A Better Tomorrow." Bricolage 28/34, two-tone | "Work Today, Build Your Future" | **RESTYLE** wording (i18n keys) — product-copy decision; two-tone split already supports it | 113–114, 203–214 |
| Supporting copy | Subline 14.5/21 muted, maxWidth 320 | "Real work opportunities" line | **KEEP** (wording decision optional) | 215–217 |
| Worker image | `Login_BG.jpeg` 900×1600 photo | Professional worker photograph | **REPLACE ASSET / INVESTIGATE** — existing photo may satisfy; client photo is a design dependency if the crop/feel differs | assets/images/Login_BG.jpeg |
| Phone input | 58dp white-on-cream pill, radius 14, focus/error states, paste-tolerant | Shows a phone input | **KEEP** logic; RESTYLE only to taste | 232–263 |
| Country code | Static `+91` prefix | "India country code" shown | **KEEP** (a selector adds noise for an India-only product) — confirm | 83, 247 |
| Primary button | Forest green `#174D38`, lg 56dp, Manrope 800 white, "Continue →" (arrow **mojibake**) | Dark-green "Get Started" | **RESTYLE** label to "Get Started" + **fix mojibake bytes** (must) | 272–279, byte check |
| OTP instruction | "We'll send a verification code (OTP)." in card | Clear OTP explanation | **KEEP**; wording review | 105–106 strings.ts |
| Legal consent | Single non-interactive sentence, no links | "Clear legal consent text" | **RESTYLE** render + **ADD** real Terms/Privacy links (URLs unknown → product decision) | 281–283 |
| Typography | Token-driven; Manrope body/Bricolage display; Indic fonts via LocaleText | Matches direction | **KEEP** | theme.ts |
| Spacing/alignment | 4dp grid, card padding 24, left-aligned text, centered column ≤800dp | Polished alignment | **KEEP** | styles 296–336 |
| Rounded corners | 24 card / 14 control radius | Similar | **KEEP** | Radius |
| Responsive | flexGrow hero gap, ScrollView, maxWidth 800, keyboard resize/padding | Adaptable | **KEEP** (verify 200% font scale on device) | 296–336 |
| Accessibility | 48dp+ targets, field/error a11y, reduced-motion; but ×1.2–1.4 `maxFontSizeMultiplier` caps on key text |良 | **KEEP**; **INVESTIGATE** whether caps violate the "no shrink" guideline for large-type users | 203–282 |
| (Unused re-instatement) | `heroEyebrow`, `trustLine`, `kycPill`, `loginHint` keys exist in all 3 locales but are **not rendered** here | Reference has none visible | **INVESTIGATE** — reinstate trust strip near CTA? | strings.ts 113–119 |

## I. Localization and responsive-layout risks `[CODE]`

- **Hook usage:** all copy comes from `useT()` → `t.auth.*`; no hardcoded English on the screen. Keys used (EN/TA/HI all present, parity-tested): `heroHeadline`, `loginCardTitle`, `loginSubtitle`, `phonePrefix`, `phoneLabel`, `phonePlaceholder`, `invalidPhone`, `sendCode`, `sending`, `legal`, plus `common.appName` (wordmark alt).
- **Actual strings:** EN headline "Work Today.\nA Better Tomorrow."; TA "இன்று வேலை செய்யுங்கள்.\nசிறந்த நாளை நோக்கி." (two lines, splits correctly); HI "आज काम।\nबेहतर कल।". Legal/label/subtitle equivalents verified in `ta.ts` 93–113 and `hi.ts` 103–119. TA `sendCode` "தொடர்க" and `legal` are long-ish but wrap.
- **Fallback behavior:** `useT` reads stored/init locale; root `ReadyGate` prevents first paint in the wrong language. Missing-key behavior is the provider's (safe fallback to EN tree) — `[INFERRED]` from provider design, not re-verified here.
- **Wrapping:** Headline/subline/buttons have no `numberOfLines` clamps → Tamil/Hindi auto-wrap; headline `maxWidth` not set (fills column), subline capped at 320. Spacing expects possible extra lines (card gap 16, flexGrow gap) — low risk.
- **Fonts:** Tamil/Devanagari faces are bundled and mapped per-locale through the LocaleText rewrite; glyph coverage was proven (`scripts/verify-glyphs.js` U+0B85–0B8A, U+0900–0910, digits). Manrope has no Indic glyphs — all Indic text must keep flowing through LocaleText (it does).
- **Geo/zodiac artifacts:** the mojibake `â†'` button suffix renders identically in all languages (suffix is locale-independent code, not a key).
- **Large-type risk:** `maxFontSizeMultiplier` caps (1.2–1.4) on headline/subline/lead may conflict with the standing "no auto-shrink" guideline — needs an explicit decision if tightened during redesign.

## J. Functional regression risks — must stay byte-equivalent

1. `normalizePhone` + Zod regex `^[6-9][0-9]{9}$` (`login.tsx` 60–64, 113, 236–241).
2. MSG91 call order and result branching (verified→token exchange→session; else reqId→`/otp`), **incl. the new native-only lazy SDK load in `src/lib/msg91.ts`** — breaks web SSR if anyone reverts to a static import.
3. `authApi.requestOtp('+91' + phone10)` body/shape and `/auth/otp/request`, `/auth/msg91/verify` contracts (`api/auth.ts`).
4. `/otp` param names: `phone`, `reqId`(widget) vs `challengeId`(sim), `cooldownSec`, `len('4')`, `devCode` — consumed at otp.tsx 136–144.
5. `establishSession` / `routeAfterLogin` (session zustand write + `/role`|`/worker`|`/employer` replace logic).
6. `index.tsx` arrival/redirect logic and 401-clean path.
7. Shared `Button` API (`variant/size/label/loading/disabled`) — used by ~all screens; changes ripple.
8. Theme tokens/single-source rule (zero hardcoded hex outside `theme.ts`).
9. `Enter` reduced-motion contract (stable element type to avoid TextInput remount/blur on Android — comment block 118–122).
10. Environment contract: `EXPO_PUBLIC_MSG91_WIDGET_ID/TOKEN_AUTH` presence toggles path; `MSG91_OTP_LENGTH=4` (otp screen derives box count; login passes `len:'4'`).
11. No consent-checkbox semantics may be added or removed silently — current behavior = display-only sentence.

## K. Recommended implementation plan for this screen (future pass)

1. **Fix the mojibake bytes** in `login.tsx` (visible arrow on the button + comment dashes): re-save file as UTF-8 with U+2192 `→` / U+2014 `—`. Smallest, highest-visibility change; independent of design decisions.
2. Preserve the current structure (bg → gradient → wordmark → flex-gap → hero → card). Retexture per reference: sizes/spacing of wordmark, headline copy decision, button label key (new `auth.getStarted` or reuse `sendCode`), then visual QA in EN+TA+HI on web preview, and device check for status-bar contrast over the photo.
3. Make legal Terms/Privacy real links only after URL decision; consider `expo-web-browser` (already a dependency).
4. If a new worker photo is wanted: source one client-side asset into `assets/images/`, keep 9:16-ish portrait, re-check gradient stops; keep the current one as fallback.
5. Do not touch: number normalization, API paths, `/otp` params, session/routing, shared `Button` signature (label-only changes at call sites), i18n parity tests (`npm test`), and the web/SSR guard in `msg91.ts`.
6. Validation gates after redesign: `npx tsc --noEmit`, `npm test`, `npm run lint`, web dev server smoke (`/login` 200), release build excluded from this audit.

## L. Questions requiring product-owner decisions

1. **Legal links:** confirm destinations/URLs for Terms of Service and Privacy Policy (and whether consent needs to be a checkbox or stays display-only).
2. **Headline copy:** adopt exact reference wording "Work Today, Build Your Future" across EN/TA/HI (TA/HI translations need owner approval), or keep "Work Today. A Better Tomorrow."?
3. **Button label:** "Get Started" vs current "Continue", and the arrow glyph (needs the mojibake fix regardless).
4. **Wordmark size/placement:** enlarge (reference shows a *large* wordmark) — which target dimensions?
5. **Worker photo:** keep `Login_BG.jpeg`, or swap for a client-supplied photograph (design dependency; no alternative asset exists today)?
6. **Country code:** confirm a static `+91` (no selector) is acceptable for launch.
7. **Unused login keys** (`trustLine`, `kycPill`, `heroEyebrow`, `loginHint`): reinstate as a trust strip, or delete from all three locales (removing them touches the parity tests)?
8. **Font-scale caps:** keep `maxFontSizeMultiplier` 1.2–1.4 on hero text, or remove them for the accessibility guideline?

---

### Bottom line — change vs. keep

**Should change (tiny set):** (1) fix the `→`/`—` mojibake bytes in `login.tsx` — the button reads "Continue â†'" today; (2) button label wording → "Get Started" + headline copy decision; (3) real Terms/Privacy links; (4) wordmark sizing; (5) optional asset swap for the hero photo.

**Must remain untouched:** `normalizePhone`/Zod validation, MSG91 flow + its new native-only lazy load, `authApi.requestOtp/verifyMsg91` contracts, `/otp` param contract, `establishSession`/`routeAfterLogin`, `index.tsx` redirects, shared `Button`/`Enter` behavior, theme-token single-source rule, and the i18n key parity tests.

*End of audit — written from source inspection; the only runtime evidence is server-HTTP (route loads, SSR shell), with no rendered-frame screenshot captured.*
