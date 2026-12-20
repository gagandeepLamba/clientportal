import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { api, ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Banner, Button, Field, Txt, useToast } from '@/components/ui';
import { Wordmark } from '@/components/Logo';
import { biometricAvailable, biometricLabel } from '@/lib/biometrics';
import { colors } from '@/theme';

export default function SignIn() {
  const { signIn, signInWithBiometrics, hasStoredSession, status } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  useEffect(() => { (async () => { setBio((await biometricAvailable()) ? await biometricLabel() : null); })(); }, []);
  const tryFace = async () => {
    const r = await signInWithBiometrics();
    if (r === 'offline') setError('No connection. Check your internet, then tap the button to try again.');
    return r;
  };
  useEffect(() => { if (status === 'locked') void tryFace(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const submit = async () => {
    if (!email.trim() || !password) { setError('Enter your email or username and your password.'); return; }
    setBusy(true); setError(null);
    try { await signIn(email, password); } catch (e) { setError(e instanceof ApiError ? e.message : 'Sign-in failed. Please try again.'); } finally { setBusy(false); }
  };
  const forgot = async () => {
    if (!email.trim()) { setError('Type your email above first, then tap Forgot password.'); return; }
    try { const r = await api<{ message: string }>('/auth/forgot', { body: { email }, auth: false }); toast(r.message); } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not send the request.'); }
  };
  const face = async () => {
    if (!hasStoredSession) { setError(`Sign in with your password once to turn on ${bio}.`); return; }
    const r = await tryFace();
    if (r === 'failed') setError(`${bio} did not open your file. Use your password.`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 18, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 8 }}><Wordmark /></View>
          <View style={{ gap: 4 }}>
            <Txt v="h2" testID="welcome">Welcome back</Txt>
            <Txt v="small" color={colors.muted}>Sign in to track your file, upload documents and reach your case team.</Txt>
          </View>
          <Field testID="email" label="Email or username" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="you@example.com" textContentType="username" />
          <Field testID="password" label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Your password" textContentType="password" onSubmitEditing={submit} />
          <Pressable onPress={forgot} accessibilityRole="button" style={{ alignSelf: 'flex-end', minHeight: 32, justifyContent: 'center' }}><Txt v="small" color={colors.red}>Forgot password?</Txt></Pressable>
          {error && <Banner tone="error">{error}</Banner>}
          <Button testID="sign-in" title="Sign in" onPress={submit} loading={busy} />
          {bio && <Button title={`Sign in with ${bio}`} kind="outline" icon="user-check" onPress={face} />}
          <View style={{ flexDirection: 'row', gap: 10, backgroundColor: colors.redTint, padding: 14, borderRadius: 12 }}>
            <Feather name="mail" size={16} color={colors.red} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}><Txt v="small" bold>First time here?</Txt><Txt v="small">Use the username and temporary password from your CMG welcome email.</Txt></View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
