import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { biometricLabel } from '@/lib/biometrics';
import { Button, Txt } from '@/components/ui';
import { colors } from '@/theme';

// Shown over the app after a minute away when Face ID / fingerprint is on. The screen underneath (and any unsent scan) is left untouched.
export function LockOverlay() {
  const { relocked, unlockApp, signOut } = useAuth();
  const [label, setLabel] = React.useState('Face ID');
  React.useEffect(() => { void biometricLabel().then(setLabel); }, []);
  React.useEffect(() => { if (relocked) void unlockApp(); }, [relocked, unlockApp]);
  if (!relocked) return null;
  return (
    <View style={styles.cover} testID="lock-overlay">
      <Txt v="h2" color="#fff">CMG is locked</Txt>
      <Button title={`Unlock with ${label}`} kind="light" onPress={() => void unlockApp()} />
      <Button title="Sign out" kind="ghost" onPress={() => void signOut()} style={{ backgroundColor: 'transparent' }} />
    </View>
  );
}
const styles = StyleSheet.create({ cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32, zIndex: 98 } });
