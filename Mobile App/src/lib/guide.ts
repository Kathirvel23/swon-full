import * as SecureStore from 'expo-secure-store';

/**
 * "Has this person already been shown the tour?" — kept on the device, one key
 * per role so a worker and an employer on the same phone each get their own
 * walkthrough. Failures (web build, locked keystore) return `false`: showing the
 * guide again is harmless, hiding it forever because storage broke is not.
 */
const key = (kind: string) => `swon_guide_${kind}_v1`;

export async function hasSeenGuide(kind: string): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(key(kind))) === '1';
  } catch {
    return false;
  }
}

export async function markGuideSeen(kind: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key(kind), '1');
  } catch {
    // nothing to do — the tour will simply show again next launch
  }
}

export async function resetGuide(kind: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key(kind));
  } catch {
    // ignore
  }
}
