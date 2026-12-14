import { Redirect, Stack } from 'expo-router';

import { Motion } from '@/constants/theme';
import { useRoleGuard } from '@/lib/useRoleGuard';

/** Employer role group — role-gated stack (architecture §10). */
export default function EmployerLayout() {
  const redirect = useRoleGuard('employer');
  if (redirect) return <Redirect href={redirect} />;
  return <Stack
      screenOptions={{
        headerShown: false,
        // Lateral fades everywhere; never a flip or a 3D card turn.
        animation: 'fade',
        animationDuration: Motion.screen,
      }}
    />;
}
