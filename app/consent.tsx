import React, { useState } from 'react';
import { Linking, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Banner, Button, Txt } from '@/components/ui';
import { PrivacyNotice } from '@/components/PrivacyNotice';
import { PRIVACY_URL } from '@/config';
import { colors } from '@/theme';

// Shown when the privacy notice changes (a new consent version): the client confirms again before using the app.
export default function Consent() {
  const { acceptConsent, signOut } = useAuth();
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const go = async () => { setBusy(true); try { await acceptConsent(); } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save. Try again.'); } finally { setBusy(false); } };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        <Txt v="h2">Before you continue</Txt>
        <Txt v="small" color={colors.muted}>Please review how CMG handles your information.</Txt>
        <PrivacyNotice />
        {PRIVACY_URL ? <Txt v="small" color={colors.red} onPress={() => Linking.openURL(PRIVACY_URL)}>Read the full privacy policy</Txt> : null}
        {error && <Banner tone="error">{error}</Banner>}
        <Button testID="accept-consent" title="I agree" onPress={go} loading={busy} />
        <Button title="Sign out" kind="ghost" onPress={signOut} />
      </ScrollView>
    </SafeAreaView>
  );
}
