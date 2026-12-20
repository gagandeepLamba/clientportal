import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Banner, Button, Field, Txt } from '@/components/ui';
import { PRIVACY_URL } from '@/config';
import { PrivacyNotice } from '@/components/PrivacyNotice';
import { colors } from '@/theme';

// First login with the welcome-email credentials forces a new password (T1), with the PIPEDA consent on the same screen.
export default function SetPassword() {
  const { setPassword, signOut } = useAuth();
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const problem = pw.length < 10 ? 'Use at least 10 characters.' : !/[a-zA-Z]/.test(pw) || !/\d/.test(pw) ? 'Use at least one letter and one number.' : pw !== pw2 ? 'The two passwords do not match.' : null;
  const submit = async () => {
    if (problem) { setError(problem); return; }
    if (!accept) { setError('Please accept the terms of use and privacy notice to continue.'); return; }
    setBusy(true); setError(null);
    try { await setPassword(pw, true); } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save your password.'); } finally { setBusy(false); }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Txt v="h2" testID="set-password-title">Choose your own password</Txt>
        <Txt v="small" color={colors.muted}>Your temporary password works once. Pick a new one to open your file.</Txt>
        <Field testID="new-password" label="New password" value={pw} onChangeText={setPw} secureTextEntry placeholder="At least 10 characters, with a number" />
        <Field testID="confirm-password" label="Repeat new password" value={pw2} onChangeText={setPw2} secureTextEntry />
        <PrivacyNotice />
        <Pressable testID="accept-terms" accessibilityRole="checkbox" accessibilityState={{ checked: accept }} onPress={() => setAccept(!accept)} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 44 }}>
          <Feather name={accept ? 'check-square' : 'square'} size={22} color={accept ? colors.red : colors.muted} />
          <Txt v="small" style={{ flex: 1 }}>I accept the terms of use and the privacy notice.{PRIVACY_URL ? <Txt v="small" color={colors.red} onPress={() => Linking.openURL(PRIVACY_URL)}> Read the privacy policy</Txt> : null}</Txt>
        </Pressable>
        {error && <Banner tone="error">{error}</Banner>}
        <Button testID="save-password" title="Save and continue" onPress={submit} loading={busy} />
        <View style={{ alignItems: 'center' }}><Pressable onPress={signOut} style={{ minHeight: 44, justifyContent: 'center' }}><Txt v="small" color={colors.muted}>Not you? Sign out</Txt></Pressable></View>
      </ScrollView>
    </SafeAreaView>
  );
}
