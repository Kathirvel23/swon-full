# MSG91 OTP Authentication — integration notes

Widget: **`SecureOTPWidgetT6UF`** · SDK: `@msg91comm/sendotp-react-native@3.1.0` · OTP: **4 digits**.

## Flow (official MSG91 + WorkBridge)

```
Mobile (React Native)                      Backend (NestJS)                 MSG91
─────────────────────                      ────────────────                 ─────
login screen: phone
  OTPWidget.sendOTP ───────────────────────────────────────────────────────► sendOtpMobile
                                                  ◄──────────── reqId ──────
otp screen: 4-digit code
  OTPWidget.verifyOTP ─────────────────────────────────────────────────────► verifyOtp
                                                  ◄──── access-token (JWT) ─
  POST /api/v1/auth/msg91/verify { accessToken } ─►
                     AuthService.verifyMsg91
                       └─ POST /widget/verifyAccessToken (authkey) ────────► verifyAccessToken
                                                  ◄─ { type:"success",
                                                       message:"91XXXXXXXXXX" }
                     find-or-create account
                     mint WorkBridge JWT + rotating refresh
  ◄──── { accessToken, refreshToken, account } ────
store tokens → route by role
```

A client-side widget success flag is **never** sufficient: no WorkBridge session
is created until MSG91 confirms the access-token server-side.

**Invisible / one-tap OTP:** if the widget completes verification during
`sendOTP`, the app exchanges that token immediately (no OTP screen).

## Secrets — where they go (never commit, never log)

| Value | Where | Sensitive? |
|---|---|---|
| MSG91 **Widget ID** | `Mobile App/.env.local` → `EXPO_PUBLIC_MSG91_WIDGET_ID` | public (widget-scoped) |
| MSG91 **widget tokenAuth** | `Mobile App/.env.local` → `EXPO_PUBLIC_MSG91_TOKEN_AUTH` | public (widget-scoped) |
| MSG91 **server Authkey** | `Backend/.env` → `MSG91_AUTHKEY` | **SECRET — backend only** |

`MSG91_BASE_URL` (optional, default `https://api.msg91.com/api/v5/widget`) can
override the widget API host.

If `EXPO_PUBLIC_MSG91_*` are empty, the login screen falls back to the simulated
backend OTP (`OTP_SIM`), so local dev works without MSG91. If `MSG91_AUTHKEY` is
empty, `POST /auth/msg91/verify` answers `503 SERVICE_UNAVAILABLE`.

## MSG91 dashboard checklist

- Widget `SecureOTPWidgetT6UF` exists.
- **Mobile Integration = ON** (required for this SDK).
- OTP length = **4**.
- Resend count/time + OTP expiry configured (verified live via `getWidgetProcess`:
  retry after 10 s, 2 retries, expiry 15 min).
- Captcha = **OFF** (required for mobile apps).
- Country restriction + channels match WorkBridge — verified live: India (`+91`),
  **send channel = WhatsApp (12)**. The dashboard's *RETRY* process is SMS (11),
  so the app passes `retryChannel: 12` explicitly on resend — WhatsApp-first,
  never a silent SMS/voice fallback (`src/lib/msg91.ts`).
- (Optional) one-tap / invisible OTP as desired.

## API base URL — dev vs production

`Mobile App/.env` ships the production default (`https://api.swon.in/api/v1`).
This route exists in the repo backend; a deployed server that predates the
feature answers `404 Cannot POST /api/v1/auth/msg91/verify` — deploy the current
backend to the API server before production clients use this flow.

For local development, override the base URL per machine in `.env.local`
(gitignored; loaded after `.env` and wins):

```
EXPO_PUBLIC_API_URL=http://<dev-machine-lan-ip>:3000/api/v1
```

Restart Metro after editing so the value is re-inlined into the bundle.

## Native build

The SDK is a **native module** (Android Java + iOS) — it needs a development
build, not Expo Go:

```bash
cd "Mobile App"
npx expo run:android        # rebuilds and links the MSG91 native module
```

Release builds: ProGuard keep rules are already added to
`android/app/proguard-rules.pro` (`com.biometrics.**`).

## Tests

- Unit: `Backend/src/auth/__tests__/msg91.service.spec.ts` (verifier + phone
  normalisation) — runs without DB/network.
- E2E: `Backend/test/msg91.e2e-spec.ts` (fake verifier) — needs the MySQL test
  DB (`mysql://root:@127.0.0.1:3307/workbridge_test`).
