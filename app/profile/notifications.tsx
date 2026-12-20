import React, { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Banner, Button, Card, Screen, ScreenTitle, Txt, useToast } from '@/components/ui';
import { pushStatus, registerForPush } from '@/lib/push';
import { colors } from '@/theme';

const WHAT = ['Your document checklist is ready', 'A document needs a new upload (with the reason)', 'A document was approved', 'Your file moved to a new stage', 'A document is about to expire (10 days before; passports also at 60 and 30)', 'An instalment is due', 'Your request was assigned or answered'];

export default function Notifications() {
  const router = useRouter(); const toast = useToast();
  const [status, setStatus] = useState<string>('…');
  useEffect(() => { void pushStatus().then(setStatus); }, []);
  const enable = async () => { const ok = await registerForPush(true); setStatus(await pushStatus()); toast(ok ? 'Notifications are on' : 'Allow notifications in your phone Settings'); if (!ok && status === 'denied') void Linking.openSettings(); };
  return (
    <Screen>
      <ScreenTitle title="Notifications and reminders" back={() => router.back()} />
      {status === 'unsupported' || Platform.OS === 'web' ? <Banner tone="info">Push notifications work in the phone app.</Banner> : status === 'granted' ? <Banner tone="ok">Notifications are on for this phone.</Banner> : <><Banner tone="warn">Notifications are off. Turn them on so you never miss a document request.</Banner><Button title="Turn on notifications" onPress={enable} /></>}
      <Card style={{ gap: 8 }}><Txt v="small" bold>We notify you when</Txt>{WHAT.map((w) => <Txt key={w} v="small" color={colors.muted}>• {w}</Txt>)}</Card>
    </Screen>
  );
}
