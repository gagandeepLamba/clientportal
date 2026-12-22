import React, { useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { api, ApiError, type Checklist, type VaultDoc } from '@/api/client';
import { Banner, Button, CaseNoteBox, Card, Field, Loading, Txt, useToast } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { deleteLocal } from '@/lib/cache';
import { humanSize, shortDate, validIsoDate } from '@/lib/format';
import { mergeToPdf, toBase64, type Page } from '@/lib/pdf';
import { pickFile, scanPages } from '@/lib/scanner';
import { trackEvent } from '@/lib/analytics';
import { MAX_UPLOAD_BYTES } from '@/config';
import { colors } from '@/theme';

// Upload (modal): Scan (auto-crop, multi-page into one PDF), Files, or From vault. Sent to the case officer; stays in the app only.
export default function Upload() {
  const router = useRouter(); const toast = useToast();
  const { itemId, opportunityId } = useLocalSearchParams<{ itemId: string; opportunityId: string }>();
  const checklist = useApi<Checklist>(`/services/${opportunityId}/checklist`);
  const vault = useApi<{ documents: VaultDoc[] }>('/vault');
  const item = checklist.data?.items.find((i) => i.id === itemId);
  const profile = item?.expiry?.profile || null;

  const [pages, setPages] = useState<Page[]>([]);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const [showVault, setShowVault] = useState(false);
  const [issue, setIssue] = useState(''); const [expiry, setExpiry] = useState(''); const [noExpiry, setNoExpiry] = useState(false);
  useEffect(() => { if (pages.length === 1) trackEvent('upload_started'); }, [pages.length]);

  const sameName = useMemo(() => (vault.data?.documents || []).filter((d) => item && d.label.trim().toLowerCase() === item.label.trim().toLowerCase()), [vault.data, item]);
  const add = (more: Page[]) => { setError(null); setPages((p) => [...p, ...more]); };

  const dateProblem = (): string | null => {
    if (!profile) return null;
    if (profile.source === 'printed') {
      if (!noExpiry && profile.expiryRequired && !validIsoDate(expiry)) return 'Enter the expiry date printed on the document (YYYY-MM-DD).';
      if (issue && !validIsoDate(issue)) return 'The issue date must look like 2026-05-21.';
      if (expiry && !validIsoDate(expiry)) return 'The expiry date must look like 2028-05-20.';
    } else if (profile.source === 'calculated' && profile.expiryRequired && !validIsoDate(issue)) return `Enter the ${(profile.baseLabel || 'issue date').toLowerCase()} (YYYY-MM-DD).`;
    return null;
  };

  const send = async () => {
    if (!item) return;
    if (!pages.length) { setError('Add the document first: scan it, pick a file, or reuse one from your vault.'); return; }
    const dp = dateProblem(); if (dp) { setError(dp); return; }
    setBusy(true); setError(null);
    let temp: string | null = null;
    try {
      const { bytes } = await mergeToPdf(pages);
      if (bytes.length > Math.min(item.maxMb, 20) * 1024 * 1024 || bytes.length > MAX_UPLOAD_BYTES) throw new Error(`This file is larger than ${Math.min(item.maxMb, 20)} MB. Remove a page or scan at a lower quality.`);
      const form = new FormData();
      if (Platform.OS === 'web') form.append('file', new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'document.pdf');
      else {
        const FS = await import('expo-file-system/legacy');
        temp = `${FS.cacheDirectory}pdf-${Date.now()}.pdf`;
        await FS.writeAsStringAsync(temp, toBase64(bytes), { encoding: FS.EncodingType.Base64 });
        form.append('file', { uri: temp, name: 'document.pdf', type: 'application/pdf' } as unknown as Blob);
      }
      if (profile) {
        if (issue) form.append('issueDate', issue);
        if (expiry && !noExpiry) form.append('expiryDate', expiry);
        if (noExpiry) form.append('noExpiry', 'true');
      }
      await api(`/checklist/${item.id}/upload`, { form });
      await deleteLocal(pages.map((p) => p.uri));   // sent: nothing stays on the phone
      trackEvent('upload_completed', { pages: pages.length });
      toast('Sent to your case officer');
      router.back();
    } catch (e) { setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Upload failed. Please try again.'); }
    finally {
      setBusy(false);
      if (temp) await deleteLocal([temp]);   // the scans stay until the upload worked, so Send can be retried
    }
  };

  const reuse = async (d: VaultDoc) => {
    if (!item) return;
    setBusy(true); setError(null);
    try { await api(`/checklist/${item.id}/use-vault`, { body: { vaultDocumentId: d.id } }); trackEvent('upload_completed', { reused: true }); toast('Reused from your vault. Your case officer will confirm it.'); router.back(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not reuse that document.'); } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 }}>
        <Pressable testID="close-upload" accessibilityLabel="Close" onPress={() => router.back()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line }}><Feather name="x" size={20} color={colors.ink} /></Pressable>
        <View style={{ flex: 1 }}><Txt v="tiny" color={colors.muted} numberOfLines={1}>Upload for {checklist.data?.service || ''}</Txt><Txt v="h3" numberOfLines={2} testID="upload-title">{item?.label || '…'}</Txt></View>
      </View>
      {checklist.loading && <Loading />}
      {checklist.data && !item && <View style={{ padding: 20 }}><Banner tone="error">This item is no longer on your checklist.</Banner></View>}
      {item && (
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {(item.notes || []).map((n) => <CaseNoteBox key={n.id} note={n} testID={`note-${n.id}`} />)}
          <View style={{ backgroundColor: colors.amberTint, borderRadius: 12, padding: 12 }}>
            <Txt v="small"><Txt v="small" bold>What we need: </Txt>{item.instructions || `A clear, complete copy of ${item.label.toLowerCase()}. PDF, JPG or PNG, up to ${Math.min(item.maxMb, 20)} MB.`}</Txt>
            {item.status === 'reupload' && item.reason ? <Txt v="small" color={colors.red} style={{ marginTop: 6 }}>Your case officer said: {item.reason}</Txt> : null}
          </View>

          <View style={{ backgroundColor: '#1F1F1F', borderRadius: 16, minHeight: 170, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 10 }}>
            {pages.length === 0 ? (<><Feather name="camera" size={28} color="#fff" /><Txt v="small" color="#fff" style={{ textAlign: 'center' }}>Place the page inside the frame. We’ll crop it for you.</Txt></>) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                {pages.map((p, i) => (
                  <View key={p.uri + i} testID={`page-${i + 1}`} style={{ width: 64, height: 84, borderRadius: 8, backgroundColor: '#333', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                    {p.kind === 'image' ? <Image source={{ uri: p.uri }} style={{ width: 64, height: 84 }} resizeMode="cover" /> : <Feather name="file-text" size={26} color="#fff" />}
                    <Pressable accessibilityLabel={`Remove page ${i + 1}`} onPress={() => setPages(pages.filter((_, j) => j !== i))} style={{ position: 'absolute', top: 2, right: 2, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}><Feather name="x" size={12} color="#fff" /></Pressable>
                    <Txt v="tiny" color="#fff" style={{ position: 'absolute', bottom: 2 }}>{i + 1}</Txt>
                  </View>
                ))}
              </View>
            )}
          </View>
          {pages.length > 0 && <Txt v="tiny" color={colors.muted} testID="page-count">{pages.length} page{pages.length === 1 ? '' : 's'} · joined into one PDF before sending{pages.some((p) => p.size) ? ` · ${humanSize(pages.reduce((s, p) => s + (p.size || 0), 0))}` : ''}</Txt>}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              { k: 'scan', icon: 'camera' as const, label: pages.length ? 'Add page' : 'Scan', run: async () => { try { add(await scanPages()); } catch (e) { setError(e instanceof Error ? e.message : 'Could not open the camera.'); } } },
              { k: 'files', icon: 'folder' as const, label: 'Files', run: async () => { try { add(await pickFile()); } catch { setError('Could not open your files.'); } } },
              { k: 'vault', icon: 'lock' as const, label: 'From vault', run: async () => setShowVault(!showVault) },
            ].map((b) => (
              <Pressable key={b.k} testID={`pick-${b.k}`} accessibilityRole="button" onPress={b.run} style={{ flex: 1, minHeight: 64, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <Feather name={b.icon} size={18} color={colors.ink} /><Txt v="tiny" bold>{b.label}</Txt>
              </Pressable>
            ))}
          </View>

          {showVault && (
            <Card style={{ padding: 0 }}>
              {!vault.data?.documents.length && <View style={{ padding: 16 }}><Txt v="small" color={colors.muted}>Your vault is empty. Approved documents appear here.</Txt></View>}
              {[...sameName, ...(vault.data?.documents || []).filter((d) => !sameName.includes(d))].map((d, i) => (
                <Pressable key={d.id} testID={`vault-pick-${d.id}`} onPress={() => void reuse(d)} style={{ padding: 14, minHeight: 56, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                  <Txt v="small" bold>{d.label}{sameName.includes(d) ? '  · same document' : ''}</Txt>
                  <Txt v="tiny" color={d.expiryState === 'expired' ? colors.red : colors.muted}>{d.expiryDate ? `Expires ${shortDate(d.expiryDate, true)}` : `Approved ${shortDate(d.approvedOn, true)}`}</Txt>
                </Pressable>
              ))}
            </Card>
          )}

          {profile && (
            <Card style={{ gap: 12 }}>
              <Txt v="small" bold>Document dates</Txt>
              {(profile.source === 'printed' || profile.source === 'calculated') && <Field testID="issue-date" label={profile.source === 'calculated' ? (profile.baseLabel || 'Issue date') : 'Issue date (optional)'} value={issue} onChangeText={setIssue} placeholder="YYYY-MM-DD" autoCapitalize="none" />}
              {profile.source === 'printed' && !noExpiry && <Field testID="expiry-date" label="Expiry date" value={expiry} onChangeText={setExpiry} placeholder="YYYY-MM-DD" autoCapitalize="none" />}
              {profile.source === 'calculated' && <Txt v="tiny" color={colors.muted}>We work out the expiry from this date{profile.validityMonths ? ` (valid ${profile.validityMonths} months)` : ''}.</Txt>}
              {profile.allowNoExpiry && <Pressable onPress={() => setNoExpiry(!noExpiry)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44 }}><Feather name={noExpiry ? 'check-square' : 'square'} size={20} color={noExpiry ? colors.red : colors.muted} /><Txt v="small">This document has no expiry date</Txt></Pressable>}
            </Card>
          )}

          {error && <Banner tone="error">{error}</Banner>}
          <Button testID="send-upload" title="Send to my case officer" onPress={send} loading={busy} />
          <Txt v="tiny" color={colors.muted} style={{ textAlign: 'center' }}>Encrypted and stored in Canada. Only your CMG team can see it.</Txt>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
