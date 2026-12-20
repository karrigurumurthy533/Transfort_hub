import type { Href } from 'expo-router';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';

import { useAuth } from '@/core/auth/auth-provider';
import { colors } from '@/theme/colors';

type AuthGuardProps = React.PropsWithChildren<{
  mode: 'guest' | 'driver';
}>;

export function AuthGuard({ mode, children }: AuthGuardProps) {
  const { isReady, isAuthenticated, nextAuthenticatedRoute } = useAuth();

  if (!isReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (mode === 'driver' && !isAuthenticated) return <Redirect href={'/(auth)/login' as Href} />;
  if (mode === 'guest' && isAuthenticated) return <Redirect href={nextAuthenticatedRoute as Href} />;

  return <>{children}</>;
}
