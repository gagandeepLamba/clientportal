import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '@/auth/AuthContext';
import type { Service } from '@/api/client';
import { Button, Card, Empty, ErrorState, Loading, Screen, StatusChip, StepBar, Txt, useToast } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { openWhatsApp } from '@/lib/handoff';
import { money, shortDate } from '@/lib/format';
import { trackScreen } from '@/lib/analytics';
import { colors } from '@/theme';

type Tab = 'active' | 'completed' | 'all';

export default function Services() {
  const router = useRouter(); const toast = useToast(); const { me } = useAuth();
  const { data, error, loading, refreshing, reload } = useApi<{ services: Service[] }>('/services', { pollMs: 30000 });
  const [tab, setTab] = useState<Tab>('active');
  useEffect(() => trackScreen('services'), []);
  const all = data?.services || [];
  const list = all.filter((s) => (tab === 'all' ? true : tab === 'active' ? !s.completed : s.completed));
  const counts = { active: all.filter((s) => !s.completed).length, completed: all.filter((s) => s.completed).length };

  return (
    <Screen onRefresh={reload} refreshing={refreshing}>
      <Txt v="h2">My services</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([['active', `Active (${counts.active})`], ['completed', `Completed (${counts.completed})`], ['all', 'All']] as [Tab, string][]).map(([k, label]) => (
          <Pressable key={k} testID={`svc-tab-${k}`} onPress={() => setTab(k)} style={{ paddingHorizontal: 14, minHeight: 34, borderRadius: 999, justifyContent: 'center', backgroundColor: tab === k ? colors.ink : '#fff', borderWidth: 1, borderColor: tab === k ? colors.ink : colors.line }}>
            <Txt v="small" color={tab === k ? '#fff' : colors.ink}>{label}</Txt>
          </Pressable>
        ))}
      </View>
      {loading && <Loading />}
      {error && !data && <ErrorState message={error.message} onRetry={reload} />}
      {data && !list.length && <Empty icon="briefcase" text={tab === 'completed' ? 'No completed services yet.' : 'No services here yet.'} />}

      {list.map((s) => (
        <Card key={s.opportunityId} testID={`service-${s.opportunityId}`} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Txt v="tiny" color={colors.muted}>{s.fileNumber}{s.startedOn ? ` · Started ${shortDate(s.startedOn, true)}` : ''}</Txt>
            <StatusChip chip={s.chip} label={s.chipLabel} />
          </View>
          <Txt v="h3">{s.title}</Txt>
          {s.completed ? <Txt v="small" color={s.chip === 'approved' ? colors.green : colors.muted}>{s.chipLabel}</Txt> : (
            <>
              <StepBar step={s.step} count={s.stepCount} />
              <Txt v="small" color={colors.muted}>Step {s.step} of {s.stepCount} · {s.stepLabel}{s.unlocked && s.itemsNeeded > 0 ? ` · ${s.itemsNeeded} item${s.itemsNeeded === 1 ? '' : 's'} needed` : ''}</Txt>
            </>
          )}
          {!s.unlocked && s.lockedMessage && <View style={{ flexDirection: 'row', gap: 8 }}><Feather name="lock" size={14} color={colors.amber} style={{ marginTop: 3 }} /><Txt v="small" color={colors.amber} style={{ flex: 1 }}>{s.lockedMessage}</Txt></View>}
          {!s.completed && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button testID={`open-checklist-${s.opportunityId}`} title="Open checklist" onPress={() => router.push({ pathname: '/documents', params: { service: String(s.opportunityId) } } as never)} style={{ flex: 1, minHeight: 42 }} />
              <Button title="Message team" kind="outline" onPress={async () => { if (me) { const t = await openWhatsApp(me, s.fileNumber); if (t) toast(t); } }} style={{ flex: 1, minHeight: 42 }} />
            </View>
          )}
          {s.nextInstalment && !s.completed && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt v="tiny" color={colors.muted} testID={`instalment-${s.opportunityId}`}>Next instalment <Txt v="tiny" bold>{money(s.nextInstalment.amount, s.nextInstalment.currency)}</Txt>{s.nextInstalment.dueDate ? ` due ${shortDate(s.nextInstalment.dueDate)}` : ''}</Txt>
              <Txt v="tiny" bold color={colors.red} onPress={() => router.push('/profile/invoices' as never)}>Invoices</Txt>
            </View>
          )}
        </Card>
      ))}

      <Pressable testID="add-service" onPress={() => router.push({ pathname: '/request', params: { type: 'new_service', n: String(Date.now()) } } as never)} style={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#D9C4C1', borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF8F7' }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}><Feather name="plus" size={18} color="#fff" /></View>
        <View style={{ flex: 1 }}><Txt v="small" bold>Add a new service</Txt><Txt v="tiny" color={colors.muted}>Your documents and details are already saved</Txt></View>
      </Pressable>
    </Screen>
  );
}
