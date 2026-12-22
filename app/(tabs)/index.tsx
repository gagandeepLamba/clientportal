import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '@/auth/AuthContext';
import type { Home } from '@/api/client';
import { Avatar, CaseNoteBox, Card, ErrorState, IconTile, Loading, Screen, SmallButton, StepBar, Txt, useToast } from '@/components/ui';
import { Leaf } from '@/components/Logo';
import { useApi } from '@/hooks/useApi';
import { openWhatsApp } from '@/lib/handoff';
import { greeting, daysLabel } from '@/lib/format';
import { trackScreen } from '@/lib/analytics';
import { colors } from '@/theme';

export default function HomeScreen() {
  const router = useRouter(); const toast = useToast(); const { me } = useAuth();
  const { data, error, loading, refreshing, reload } = useApi<Home>('/home', { pollMs: 30000 });
  useEffect(() => trackScreen('home'), []);
  const file = data?.activeFile;

  return (
    <Screen onRefresh={reload} refreshing={refreshing}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Leaf size={30} />
        <View style={{ flex: 1 }}><Txt v="tiny" color={colors.muted}>{greeting()}</Txt><Txt v="h3" testID="home-name">{data?.me.name || me?.name}</Txt></View>
        <Pressable accessibilityLabel="Notifications" onPress={() => router.push('/profile/notifications' as never)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="bell" size={18} color={colors.ink} />
          {(data?.documentsNeeded.count || 0) > 0 && <View style={{ position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red }} />}
        </Pressable>
        <Pressable testID="open-profile" accessibilityLabel="Profile" onPress={() => router.push('/profile' as never)}><Avatar text={data?.me.initials || me?.initials || ''} size={40} /></Pressable>
      </View>

      {loading && <Loading />}
      {error && !data && <ErrorState message={error.message} onRetry={reload} />}

      {file && (
        <Pressable testID="active-file" accessibilityRole="button" onPress={() => router.push({ pathname: '/services' } as never)} style={{ backgroundColor: colors.red, borderRadius: 18, padding: 18, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt v="kicker" color="rgba(255,255,255,0.85)">Active file · {file.fileNumber}</Txt><Feather name="chevron-right" size={18} color="#fff" /></View>
          <Txt v="h2" color="#fff">{file.title}</Txt>
          <StepBar step={file.step} count={file.stepCount} onDark />
          <Txt v="small" color="#fff">Step {file.step} of {file.stepCount} · {file.stepLabel}</Txt>
        </Pressable>
      )}

      {data && (data.fileNotes || []).length > 0 && <View style={{ gap: 8 }}>{(data.fileNotes || []).map((n) => <CaseNoteBox key={n.id} note={n} testID={`file-note-${n.id}`} />)}</View>}

      {data && data.documentsNeeded.count > 0 && (
        <Card style={{ gap: 4, paddingVertical: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red }} />
            <Txt v="small" bold style={{ flex: 1 }} testID="docs-needed">{data.documentsNeeded.count} document{data.documentsNeeded.count === 1 ? '' : 's'} needed from you</Txt>
            <Txt v="small" color={colors.red} onPress={() => router.push('/documents')}>See all</Txt>
          </View>
          {data.documentsNeeded.items.map((d) => (
            <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
              <View style={{ flex: 1 }}><Txt v="small" bold numberOfLines={1}>{d.label}</Txt>{d.reupload && d.reason ? <Txt v="tiny" color={colors.red} numberOfLines={1}>{d.reason}</Txt> : d.service ? <Txt v="tiny" color={colors.muted} numberOfLines={1}>{d.service}</Txt> : null}</View>
              <SmallButton testID={`home-upload-${d.id}`} title={d.reupload ? 'Fix' : 'Upload'} kind={d.reupload ? 'red' : 'dark'} onPress={() => router.push({ pathname: '/upload/[itemId]', params: { itemId: d.id, opportunityId: String(d.opportunityId) } } as never)} />
            </View>
          ))}
        </Card>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {[
          { key: 'upload', icon: 'upload' as const, label: 'Upload a document', onPress: () => router.push('/documents') },
          { key: 'wa', icon: 'message-circle' as const, label: 'WhatsApp my case team', tint: colors.greenTint, color: colors.green, onPress: async () => { if (me) { const t = await openWhatsApp(me, file?.fileNumber || me.clientCode); if (t) toast(t); } } },
          { key: 'service', icon: 'plus' as const, label: 'Add a new service', onPress: () => router.push({ pathname: '/request', params: { type: 'new_service', n: String(Date.now()) } } as never) },
          { key: 'consult', icon: 'calendar' as const, label: 'Book a consultation', onPress: () => router.push({ pathname: '/request', params: { type: 'consultation', n: String(Date.now()) } } as never) },
        ].map((a) => (
          <Card key={a.key} testID={`quick-${a.key}`} onPress={a.onPress} style={{ width: '47.5%', gap: 10, minHeight: 96 }}>
            <IconTile icon={a.icon} tint={a.tint} color={a.color} /><Txt v="small" bold>{a.label}</Txt>
          </Card>
        ))}
      </View>

      {data?.expiryAlerts.map((a) => (
        <View key={a.documentId} testID="expiry-alert" style={{ flexDirection: 'row', gap: 10, backgroundColor: colors.amberTint, padding: 14, borderRadius: 14, alignItems: 'center' }}>
          <Feather name="clock" size={18} color={colors.amber} />
          <Txt v="small" style={{ flex: 1 }}><Txt v="small" bold>{a.label} {daysLabel(a.daysLeft)}.</Txt>{a.daysLeft >= 0 ? ' Renew it before your application is submitted.' : ' Please upload a renewed copy.'}</Txt>
        </View>
      ))}
    </Screen>
  );
}
