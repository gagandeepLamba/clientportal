import React, { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { confirmAction } from '@/lib/confirm';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { api, ApiError, saveSession } from '@/api/client';
import { Banner, Button, Card, Field, Screen, ScreenTitle, Txt, useToast } from '@/components/ui';
import { useAuth } from '@/auth/AuthContext';
import { PRIVACY_URL } from '@/config';
import { biometricAvailable, biometricEnabled, biometricLabel, setBiometricEnabled } from '@/lib/biometrics';
import { colors } from '@/theme';

export default function Security() {
  const router = useRouter(); const toast = useToast(); const { signOut } = useAuth();
  const [bio, setBio] = useState<{ available: boolean; on: boolean; label: string }>({ available: false, on: false, label: 'Face ID' });
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => { (async () => setBio({ available: await biometricAvailable(), on: await biometricEnabled(), label: await biometricLabel() }))(); }, []);
  const toggle = async () => { await setBiometricEnabled(!bio.on); setBio({ ...bio, on: !bio.on }); };
  const change = async () => {
    if (pw.length < 10 || !/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) { setError('Use at least 10 characters, with a letter and a number.'); return; }
    if (pw !== pw2) { setError('The two passwords do not match.'); return; }
    setBusy(true); setError(null);
    try { const r = await api<{ accessToken: string; refreshToken: string; refreshExpiresAt: number }>('/auth/password', { body: { newPassword: pw, acceptTerms: true } }); await saveSession(r); setPw(''); setPw2(''); toast('Password changed. Other devices are signed out.'); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not change your password.'); } finally { setBusy(false); }
  };
  const del = () => confirmAction('Request account deletion?', 'We will ask your CMG team to delete your app account. Records the College requires us to keep (your closed files) stay in our system.', 'Request deletion', async () => { try { const r = await api<{ message: string }>('/account/deletion', { body: {} }); toast(r.message); } catch (e) { toast(e instanceof ApiError ? e.message : 'Could not send'); } });
  return (
    <Screen>
      <ScreenTitle title="Security" back={() => router.back()} />
      {bio.available && (
        <Pressable testID="toggle-biometric" onPress={toggle} style={{ minHeight: 56, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Feather name="user-check" size={18} color={colors.ink} /><Txt v="small" style={{ flex: 1 }}>Open with {bio.label}</Txt><Txt v="small" bold color={bio.on ? colors.green : colors.muted}>{bio.on ? 'On' : 'Off'}</Txt>
        </Pressable>
      )}
      <Card style={{ gap: 12 }}>
        <Txt v="small" bold>Change password</Txt>
        <Field label="New password" value={pw} onChangeText={setPw} secureTextEntry /><Field label="Repeat new password" value={pw2} onChangeText={setPw2} secureTextEntry />
        {error && <Banner tone="error">{error}</Banner>}
        <Button title="Change password" kind="outline" onPress={change} loading={busy} />
      </Card>
      <Card style={{ gap: 6 }}><Txt v="small" bold>Privacy</Txt><Txt v="tiny" color={colors.muted}>Documents are never saved to your phone’s photos or files. App content is hidden when you switch apps. Sessions end after 30 days or when your password changes.</Txt>{PRIVACY_URL ? <Txt v="small" color={colors.red} onPress={() => Linking.openURL(PRIVACY_URL)}>Privacy policy</Txt> : null}</Card>
      <View style={{ gap: 10 }}><Button title="Request account deletion" kind="outline" onPress={del} /><Button title="Sign out" kind="ghost" onPress={signOut} /></View>
    </Screen>
  );
}
