import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { confirmAction } from '@/lib/confirm';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { api, ApiError, type Checklist, type ChecklistItem, type Service, type VaultDoc } from '@/api/client';
import { Bar, Banner, CaseNoteBox, Card, Empty, ErrorState, Loading, Pill, Screen, Segmented, SmallButton, Txt, useToast } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { daysLabel, shortDate } from '@/lib/format';
import { viewDocument } from '@/lib/viewDocument';
import { trackScreen } from '@/lib/analytics';
import { colors } from '@/theme';

type View_ = 'checklist' | 'vault';
const STATUS: Record<ChecklistItem['status'], { icon: keyof typeof Feather.glyphMap; color: string; tint: string }> = {
  to_upload: { icon: 'arrow-up', color: colors.muted, tint: '#F0EDEA' }, under_review: { icon: 'clock', color: colors.amber, tint: colors.amberTint },
  reupload: { icon: 'alert-circle', color: colors.red, tint: colors.redTint }, approved: { icon: 'check', color: colors.green, tint: colors.greenTint },
};
const STATUS_TEXT = { to_upload: 'To upload', under_review: 'Under review by your case officer', reupload: 'Re-upload needed', approved: 'Approved' } as const;

export default function Documents() {
  const router = useRouter(); const toast = useToast();
  const params = useLocalSearchParams<{ service?: string }>();
  const services = useApi<{ services: Service[] }>('/services');
  const vault = useApi<{ documents: VaultDoc[] }>('/vault', { pollMs: 60000 });
  const [view, setView] = useState<View_>('checklist');
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => trackScreen('documents'), []);
  useEffect(() => { if (params.service) setPicked(Number(params.service)); }, [params.service]);

  const list = services.data?.services || [];
  const current = useMemo(() => list.find((s) => s.opportunityId === picked) || list.find((s) => !s.completed) || list[0] || null, [list, picked]);
  // Re-read every 30 s while open: a payment verified in the CRM shows the checklist within a minute (T2).
  const checklist = useApi<Checklist>(current ? `/services/${current.opportunityId}/checklist` : null, { pollMs: 30000 });
  const items = checklist.data?.items || [];
  const approved = checklist.data?.progress.approved || 0; const total = checklist.data?.progress.total || 0;
  const pct = total ? Math.round((approved / total) * 100) : 0;
  const refresh = () => { void services.refetch(); void checklist.refetch(); void vault.refetch(); };

  const askRemoval = (d: VaultDoc) => confirmAction('Ask the team to remove it?', `Approved documents cannot be deleted in the app. We will ask your CMG team to remove "${d.label}".`, 'Ask the team', async () => { try { await api('/requests', { body: { type: 'question', note: `Please remove "${d.label}" from my vault.` } }); toast('Request sent to your team'); } catch (e) { toast(e instanceof ApiError ? e.message : 'Could not send'); } }, false);

  return (
    <Screen onRefresh={refresh} refreshing={checklist.refreshing}>
      <Txt v="h2">Documents</Txt>
      <Segmented<View_> value={view} onChange={setView} options={[{ key: 'checklist', label: 'Checklist' }, { key: 'vault', label: `My vault (${vault.data?.documents.length ?? 0})` }]} />

      {view === 'checklist' && (
        <>
          {services.loading && <Loading />}
          {services.error && !services.data && <ErrorState message={services.error.message} onRetry={services.reload} />}
          {services.data && !list.length && <Empty icon="folder" text="You have no active service yet. Your checklist appears here after your first payment is verified." />}
          {current && (
            <>
              <Pressable testID="service-picker" accessibilityRole="button" onPress={() => setOpen(!open)} style={{ minHeight: 46, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt v="small" numberOfLines={1} style={{ flex: 1 }}>{current.title}</Txt><Feather name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
              </Pressable>
              {open && <Card style={{ padding: 4 }}>{list.map((s) => <Pressable key={s.opportunityId} testID={`pick-${s.opportunityId}`} onPress={() => { setPicked(s.opportunityId); setOpen(false); }} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}><Txt v="small" bold={s.opportunityId === current.opportunityId}>{s.title}</Txt></Pressable>)}</Card>}

              {checklist.loading && <Loading />}
              {checklist.data?.locked && <Banner tone="warn">{checklist.data.message}{checklist.data.due ? ` Next payment: ${checklist.data.due.currency} ${checklist.data.due.amount.toFixed(2)}${checklist.data.due.dueDate ? ` due ${shortDate(checklist.data.due.dueDate)}` : ''}.` : ''}</Banner>}
              {checklist.data && !checklist.data.locked && !items.length && <Banner tone="info">{checklist.data.message || 'Your consultant is preparing your checklist.'}</Banner>}
              {checklist.data && !checklist.data.locked && items.length > 0 && (
                <>
                  <View style={{ gap: 6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt v="small" bold testID="progress-text">{approved} of {total} approved</Txt><Txt v="small" color={colors.muted}>{pct}%</Txt></View>
                    <Bar pct={pct} />
                  </View>
                  {(checklist.data.fileNotes || []).length > 0 && <View style={{ gap: 8 }}>{(checklist.data.fileNotes || []).map((n) => <CaseNoteBox key={n.id} note={n} testID={`file-note-${n.id}`} />)}</View>}
                  <Card style={{ padding: 0 }}>
                    {items.map((it, i) => {
                      const st = STATUS[it.status];
                      const expSoon = it.expiry?.daysLeft != null && it.expiry.daysLeft <= 60 && it.status === 'approved';
                      return (
                        <View key={it.id} testID={`row-${it.key}`}>
                        <Pressable testID={`item-${it.key}`} onPress={() => it.status === 'approved' || it.status === 'under_review' ? void viewDocument(it.id).catch(() => toast('Could not open the file')) : router.push({ pathname: '/upload/[itemId]', params: { itemId: it.id, opportunityId: String(current.opportunityId) } } as never)}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 64, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: st.tint, alignItems: 'center', justifyContent: 'center' }}><Feather name={st.icon} size={15} color={st.color} /></View>
                          <View style={{ flex: 1, gap: 1 }}>
                            <Txt v="small" bold numberOfLines={2}>{it.label}{it.applicant ? ` · ${it.applicant}` : ''}</Txt>
                            <Txt v="tiny" color={it.status === 'reupload' ? colors.red : it.status === 'approved' ? colors.green : colors.muted} testID={`status-${it.key}`}>{STATUS_TEXT[it.status]}{it.status === 'reupload' && it.reason ? `: ${it.reason}` : ''}{it.status === 'approved' && it.expiry?.date ? ` · expires ${shortDate(it.expiry.date, true)}` : ''}</Txt>
                            {it.status === 'to_upload' && it.usedFor && <Txt v="tiny" color={colors.muted}>Also used for {it.usedFor.join(', ')}</Txt>}
                            {it.reused && it.status === 'under_review' && <Txt v="tiny" color={colors.muted}>Reused from your vault</Txt>}
                          </View>
                          {it.status === 'reupload' && <SmallButton testID={`fix-${it.key}`} kind="red" title="Fix" onPress={() => router.push({ pathname: '/upload/[itemId]', params: { itemId: it.id, opportunityId: String(current.opportunityId) } } as never)} />}
                          {it.status === 'to_upload' && <SmallButton testID={`upload-${it.key}`} title="Upload" onPress={() => router.push({ pathname: '/upload/[itemId]', params: { itemId: it.id, opportunityId: String(current.opportunityId) } } as never)} />}
                          {expSoon && <Pill label="Expiring" bg={colors.amberTint} fg={colors.amber} />}
                        </Pressable>
                        {(it.notes || []).length > 0 && <View style={{ gap: 8, paddingHorizontal: 14, paddingBottom: 12 }}>{(it.notes || []).map((n) => <CaseNoteBox key={n.id} note={n} testID={`note-${n.id}`} />)}</View>}
                        </View>
                      );
                    })}
                  </Card>
                  <View style={{ flexDirection: 'row', gap: 12, backgroundColor: colors.ink, borderRadius: 14, padding: 14 }}>
                    <Feather name="lock" size={16} color="#fff" style={{ marginTop: 3 }} />
                    <Txt v="small" color="#fff" style={{ flex: 1 }}><Txt v="small" bold color="#fff">Your vault keeps every approved document</Txt>, so your next service starts with them already on file.</Txt>
                  </View>
                </>
              )}
            </>
          )}
        </>
      )}

      {view === 'vault' && (
        <>
          {vault.loading && <Loading />}
          {vault.error && !vault.data && <ErrorState message={vault.error.message} onRetry={vault.reload} />}
          {vault.data && !vault.data.documents.length && <Empty icon="shield" text="Approved documents appear here and are reused for your next service." />}
          <Card style={{ padding: 0 }}>
            {(vault.data?.documents || []).map((d, i) => (
              <Pressable key={d.id} testID={`vault-${d.id}`} onPress={() => void viewDocument(d.id).catch(() => toast('Could not open the file'))} onLongPress={() => askRemoval(d)} style={{ padding: 14, minHeight: 64, gap: 2, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt v="small" bold>{d.label}{d.applicant ? ` · ${d.applicant}` : ''}</Txt>
                  <Txt v="tiny" color={colors.muted}>Approved {shortDate(d.approvedOn, true)}{d.usedFor.length ? ` · used for ${d.usedFor.join(', ')}` : ''}</Txt>
                  {d.expiryDate && <Txt v="tiny" color={d.expiryState === 'expired' ? colors.red : d.expiryState === 'soon' ? colors.amber : colors.muted}>Expires {shortDate(d.expiryDate, true)}{d.daysLeft != null ? ` (${daysLabel(d.daysLeft)})` : ''}</Txt>}
                </View>
                <Pressable accessibilityLabel={`Ask the team to remove ${d.label}`} hitSlop={10} onPress={() => askRemoval(d)}><Feather name="more-vertical" size={18} color={colors.muted} /></Pressable>
              </Pressable>
            ))}
          </Card>
          {!!vault.data?.documents.length && <Txt v="tiny" color={colors.muted}>Approved documents cannot be deleted here. Tap ⋮ to ask your team to remove one.</Txt>}
        </>
      )}
    </Screen>
  );
}
