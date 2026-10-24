/**
 * Dynamic Expo app config — app.json is the static base; this file layers
 * build-time secrets from the environment (Expo loads `Mobile App/.env`
 * before evaluating this file, see `npx expo install` output "env: load .env").
 *
 * Exports a FUNCTION receiving `{ config }` (the app.json `expo` object).
 * Spreading that injected config — rather than re-requiring app.json — is what
 * marks the static config as "used" for Expo Doctor's common-issues check
 * (@expo/config evalConfig: the base-config symbol must survive the spread).
 *
 * GOOGLE_MAPS_API_KEY (required for Google tiles on Android)
 *   Google Cloud project → enable "Maps SDK for Android" → create an API key
 *   restricted to Android apps: package `com.swon.app` + the
 *   build's SHA-1. Set it in `Mobile App/.env.local` (NOT committed) — see
 *   `.env.example`. Cost: Google's free monthly credit (~$200) covers demo
 *   scale; billing account required by Google before the key activates.
 *   Without it the map still renders but Google stamps
 *   "For development purposes only" — tiles are NOT blocked, just watermarked.
 *
 * GOOGLE_MAPS_IOS_KEY (optional, future iOS builds → Apple Maps has no key).
 *
 * This is the single place map-provider credentials are read — the
 * react-native-maps config plugin below injects them into the native build
 * (AndroidManifest meta-data / iOS Info.plist). No key is ever committed.
 */
module.exports = ({ config }) => {
  const androidGoogleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY ?? '';
  const iosGoogleMapsApiKey = process.env.GOOGLE_MAPS_IOS_KEY ?? '';

  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      [
        'react-native-maps',
        {
          androidGoogleMapsApiKey,
          ...(iosGoogleMapsApiKey ? { iosGoogleMapsApiKey } : {}),
        },
      ],
    ],
  };
};
