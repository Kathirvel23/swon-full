import { Redirect, Stack } from 'expo-router';

import { useRoleGuard } from '@/lib/useRoleGuard';

/** Worker role group — role-gated stack (architecture §10). */
export default function WorkerLayout() {
  const redirect = useRoleGuard('worker');
  if (redirect) return <Redirect href={redirect} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
