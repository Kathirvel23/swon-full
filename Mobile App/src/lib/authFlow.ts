import type { useRouter } from 'expo-router';

import type { OtpVerifyResult } from '@/api/auth';
import { useSession } from '@/store/session';

/** The object returned by expo-router's useRouter (replace/push/…). */
type AppRouter = ReturnType<typeof useRouter>;

/**
 * Shared post-verification session handling — ONE place so the MSG91 widget
 * path and the simulated backend-OTP path (OTP_SIM) end identically. Both
 * routes only ever pass a backend-issued token pair here (the MSG91 access
 * token has already been exchanged server-side by the time this runs).
 */

/** Persist the WorkBridge token pair + mirror the account summary. */
export async function establishSession(result: OtpVerifyResult): Promise<void> {
  const { setTokens, setAccount } = useSession.getState();
  await setTokens(result.accessToken, result.refreshToken);
  setAccount({
    publicId: result.account.publicId,
    role: result.account.role,
    status: result.account.status,
    isNewAccount: result.account.isNewAccount,
  });
}

/**
 * The role picker is only valid in the run that just verified the OTP. A cold
 * start (or a cleared cache) that finds a role-less account goes back to login
 * instead of resurrecting the picker — owner report 2026-12-05: reopening the
 * app showed "which role are you?" when it should have asked for a number.
 */
let rolePickerArmed = false;
export const armRolePicker = (): void => {
  rolePickerArmed = true;
};
export const disarmRolePicker = (): void => {
  rolePickerArmed = false;
};
export const isRolePickerArmed = (): boolean => rolePickerArmed;

/**
 * Route after a successful login: brand-new account (or role not chosen yet) →
 * the role picker (§11.1); otherwise the role home. Unchanged from the original
 * OTP screen behaviour.
 */
export function routeAfterLogin(router: AppRouter, account: OtpVerifyResult['account']): void {
  if (account.isNewAccount || !account.role) {
    armRolePicker();
    router.replace('/role');
  } else if (account.role === 'employer') router.replace('/employer');
  else router.replace('/worker');
}
