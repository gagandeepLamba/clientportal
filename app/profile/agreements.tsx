import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import type { AgreementItem } from '@/api/client';
import { Card, Empty, Loading, Pill, Screen, ScreenTitle, Txt } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { money, shortDate } from '@/lib/format';
import { colors } from '@/theme';

export default function Agreements() {
  const router = useRouter();
  const { data, loading } = useApi<{ agreements: AgreementItem[] }>('/agreements');
  return (
    <Screen>
      <ScreenTitle title="Signed agreements" back={() => router.back()} />
      {loading && <Loading />}
      {data && !data.agreements.length && <Empty icon="edit-3" text="Your signed agreements will appear here." />}
      {(data?.agreements || []).map((a) => (
        <Card key={a.opportunityId} testID={`agreement-${a.number}`} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt v="small" bold style={{ flex: 1 }}>{a.service}</Txt><Pill label={/sign|upload/i.test(a.status) ? 'Signed' : a.status} bg={colors.greenTint} fg={colors.green} /></View>
          <Txt v="tiny" color={colors.muted}>{a.number}{a.signedDate ? ` · signed ${shortDate(String(a.signedDate).slice(0, 10), true)}` : ''}{a.total ? ` · ${money(a.total, a.currency)}` : ''}</Txt>
        </Card>
      ))}
    </Screen>
  );
}
