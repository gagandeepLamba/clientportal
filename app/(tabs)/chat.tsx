import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '@/auth/AuthContext';
import type { AppRequest, Service } from '@/api/client';
import { Avatar, Button, Card, Empty, Pill, Screen, Txt, useToast } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { openWhatsApp } from '@/lib/handoff';
import { shortDate } from '@/lib/format';
import { trackScreen } from '@/lib/analytics';
import { colors } from '@/theme';

const STATUS_COLOR: Record<string, [string, string]> = { new: [colors.blueTint, colors.blue], assigned: [colors.blueTint, colors.blue], in_progress: [colors.amberTint, colors.amber], answered: [colors.greenTint, colors.green], closed: ['#EEEBE8', colors.muted] };

// Chat: hand-off to the case WhatsApp group (spec 3.3) and the client's requests (3.2).
export default function Chat() {
  const toast = useToast(); const { me } = useAuth();
  const requests = useApi<{ requests: AppRequest[] }>('/requests', { pollMs: 30000 });
  const services = useApi<{ services: Service[] }>('/services');
  useEffect(() => trackScreen('chat'), []);
  if (!me) return null;
  const all = services.data?.services || [];
  const file = all.find((s) => !s.completed && s.unlocked) || all.find((s) => !s.completed) || all[0];
  const fileNumber = file?.fileNumber || me.clientCode;
  const go = async (message?: string) => { const t = await openWhatsApp(me, fileNumber, message); if (t) toast(t); };

  return (
    <Screen onRefresh={requests.reload} refreshing={requests.refreshing}>
      <Txt v="h2">Talk to your team</Txt>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row' }}>{me.team.length ? me.team.map((t, i) => <View key={t.role} style={{ marginLeft: i ? -8 : 0 }}><Avatar text={t.initials} size={36} dark={i % 2 === 0} /></View>) : <Avatar text="CMG" size={36} />}</View>
          <View style={{ flex: 1 }}><Txt v="small" bold>Your case team</Txt><Txt v="tiny" color={colors.muted}>{me.team.length ? me.team.map((t) => `${t.name} (${t.role})`).join(', ') : 'Your team will be assigned soon'}</Txt></View>
        </View>
        <Txt v="tiny" color={colors.muted}>Your private WhatsApp group for file {fileNumber}. Replies {me.whatsapp.hours}.</Txt>
        <Button testID="open-whatsapp" title={me.whatsapp.groupUrl ? 'Open my WhatsApp group' : 'Chat with our team on WhatsApp'} kind="whatsapp" icon="message-circle" onPress={() => go()} />
      </Card>

      <View style={{ gap: 8 }}>
        <Txt v="small" bold>Start with a ready message</Txt>
        <Card style={{ padding: 0 }}>
          {me.whatsapp.readyMessages.map((m, i) => (
            <Pressable key={m} testID={`ready-${i}`} accessibilityRole="button" onPress={() => go(m)} style={{ minHeight: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
              <Txt v="small" style={{ flex: 1 }}>{m}</Txt><Feather name="chevron-right" size={16} color="#B8B3AF" />
            </Pressable>
          ))}
        </Card>
        <Txt v="tiny" color={colors.muted}>{me.whatsapp.groupUrl ? 'Each message is copied with your file number. Paste it in your group.' : 'Each message opens WhatsApp with your file number already typed.'}</Txt>
      </View>

      <View style={{ gap: 8 }}>
        <Txt v="small" bold>My requests</Txt>
        {requests.data && !requests.data.requests.length && <Empty icon="inbox" text="Requests you send from the + tab show up here." />}
        {(requests.data?.requests || []).map((r) => {
          const [bg, fg] = STATUS_COLOR[r.status] || STATUS_COLOR.new;
          return (
            <Card key={r.id} testID={`request-${r.id}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Txt v="small" bold numberOfLines={1}>{r.title}</Txt>
                <Txt v="tiny" color={colors.muted}>{r.typeLabel} · Sent {shortDate(r.createdAt.slice(0, 10))}{r.counsellor ? ` · ${r.counsellor}` : ''}{r.forName ? ` · for ${r.forName}` : ''}</Txt>
              </View>
              <Pill label={r.statusLabel} bg={bg} fg={fg} />
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
