import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { ToastProvider, Txt } from '@/components/ui';
import { usePrivacyShield } from '@/lib/privacy';
import { LockOverlay } from '@/components/LockOverlay';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

// Sends the person to the right place for their state: sign in, forced new password, consent, or the app.
function Gate() {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  useEffect(() => {
    if (status === 'loading') return;
    const first = segments[0] as string | undefined;
    const target = { signedOut: 'sign-in', locked: 'sign-in', passwordChange: 'set-password', consent: 'consent', ready: '(tabs)' }[status];
    if (first !== target && !(status === 'ready' && ['upload', 'profile'].includes(first || ''))) router.replace(`/${target}` as never);
  }, [status, segments, router]);
  if (status === 'loading') return <View style={styles.center}><ActivityIndicator color={colors.red} /></View>;
  return <Slot />;
}

export default function Root() {
  const [loaded] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  const hidden = usePrivacyShield();
  useEffect(() => { if (loaded) void SplashScreen.hideAsync(); }, [loaded]);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <StatusBar style="dark" />
          <Gate />
          <LockOverlay />
          {hidden && <View style={styles.cover} pointerEvents="none"><Txt v="h2" color="#fff">Commonwealth Migration Group</Txt></View>}
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', zIndex: 99 },
});
