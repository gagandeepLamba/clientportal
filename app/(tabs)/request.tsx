import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { api, ApiError, type Me } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Banner, Button, Card, Field, Loading, Pills, Screen, Txt, useToast } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { trackEvent, trackScreen } from '@/lib/analytics';
import { shortDate } from '@/lib/format';
import { colors } from '@/theme';

type Catalog = { types: { key: string; label: string }[]; services: string[] };
const ICON: Record<string, keyof typeof Feather.glyphMap> = { new_service: 'plus', consultation: 'calendar', family_help: 'users', question: 'file-text' };
const RELATIONS = ['Spouse / partner', 'Child', 'Parent', 'Sibling', 'Other'];

// Request (centre tab): turns an existing client into repeat business. Every request lands in the CRM under the existing client profile.
export default function Request() {
  const router = useRouter(); const toast = useToast(); const { me, refreshMe } = useAuth();
  const params = useLocalSearchParams<{ type?: string }>();
  const catalog = useApi<Catalog>('/catalog');
  const [type, setType] = useState<string>('new_service');
  const [service, setService] = useState<string | null>(null);
  const [who, setWho] = useState<'me' | string>('me');   // 'me' | family id | 'new'
  const [newName, setNewName] = useState(''); const [newRel, setNewRel] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ firstReplyDue: string | null } | null>(null);
  useEffect(() => trackScreen('request'), []);
  useEffect(() => { if (params.type) { setType(String(params.type)); setSent(null); } }, [params.type]);

  const family = (me as Me | null)?.family || [];
  const needsService = type === 'new_service';
  const showService = type !== 'question';

  const submit = async () => {
    setError(null);
    if (needsService && !service) { setError('Choose the service you want.'); return; }
    if (['question', 'family_help'].includes(type) && note.trim().length < 3) { setError('Tell us a little more so we can help.'); return; }
    if (who === 'new' && newName.trim().length < 2) { setError('Enter the name of the person this is for.'); return; }
    setBusy(true);
    try {
      const body: Record<string, unknown> = { type, service: showService ? service : undefined, note, forWho: who === 'me' ? 'self' : who === 'new' ? 'family_new' : 'family' };
      body.forWho = who === 'me' ? 'self' : who === 'new' ? 'new' : 'family';
      if (who !== 'me' && who !== 'new') body.familyMemberId = Number(who);
      if (who === 'new') { body.forName = newName; body.forRelationship = newRel; }
      const res = await api<{ firstReplyDue: string | null }>('/requests', { body });
      trackEvent('request_sent', { type });
      setSent(res); setNote(''); setService(null); setWho('me'); setNewName(''); void refreshMe();
      toast('Request sent');
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not send your request.'); } finally { setBusy(false); }
  };

  if (sent) {
    return (
      <Screen>
        <Card style={{ alignItems: 'center', gap: 12, padding: 28 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.greenTint, alignItems: 'center', justifyContent: 'center' }}><Feather name="check" size={28} color={colors.green} /></View>
          <Txt v="h2" testID="request-sent">Request sent</Txt>
          <Txt v="small" color={colors.muted} style={{ textAlign: 'center' }}>Your counsellor will reply within 1 business day{sent.firstReplyDue ? ` (by ${shortDate(sent.firstReplyDue)})` : ''}. You can follow it in Chat › My requests.</Txt>
          <Button title="See my requests" onPress={() => { setSent(null); router.push('/chat'); }} style={{ alignSelf: 'stretch' }} />
          <Button title="Send another" kind="outline" onPress={() => setSent(null)} style={{ alignSelf: 'stretch' }} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ gap: 16 }}>
        <Txt v="h2">How can we help?</Txt>
        {catalog.loading && <Loading />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {(catalog.data?.types || []).map((t) => (
            <Pressable key={t.key} testID={`type-${t.key}`} accessibilityRole="button" accessibilityState={{ selected: type === t.key }} onPress={() => setType(t.key)}
              style={{ width: '48%', minHeight: 56, borderRadius: 14, borderWidth: 1.5, borderColor: type === t.key ? colors.red : colors.line, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
              <Feather name={ICON[t.key] || 'help-circle'} size={16} color={type === t.key ? colors.red : colors.ink} /><Txt v="small" bold color={type === t.key ? colors.red : colors.ink} style={{ flex: 1 }}>{t.label}</Txt>
            </Pressable>
          ))}
        </View>

        <Card style={{ gap: 14 }}>
          {showService && (<View style={{ gap: 8 }}><Txt v="small" bold>{needsService ? 'Which service?' : 'Which service? (optional)'}</Txt><Pills value={service} onChange={setService} options={(catalog.data?.services || []).slice(0, 40).map((s) => ({ key: s, label: s }))} /></View>)}
          <View style={{ gap: 8 }}>
            <Txt v="small" bold>Who is it for?</Txt>
            <Pills value={who} onChange={setWho} options={[{ key: 'me', label: 'Me' }, ...family.map((f) => ({ key: String(f.id), label: f.fullName })), { key: 'new', label: '+ Add' }]} />
            {who === 'new' && (<View style={{ gap: 10 }}><Field testID="for-name" label="Their full name" value={newName} onChangeText={setNewName} /><Pills value={newRel} onChange={setNewRel} options={RELATIONS.map((r) => ({ key: r, label: r }))} /></View>)}
          </View>
          <Field testID="request-note" label={`Anything we should know?${['question', 'family_help'].includes(type) ? '' : ' (optional)'}`} value={note} onChangeText={setNote} multiline numberOfLines={3} placeholder="e.g. They want to visit for my daughter’s birth in May" style={{ minHeight: 84, textAlignVertical: 'top', paddingTop: 12 }} />
        </Card>
        <Banner tone="ok">We reuse your saved profile and documents. Reply within 1 business day.</Banner>
        {error && <Banner tone="error">{error}</Banner>}
        <Button testID="send-request" title="Send request" onPress={submit} loading={busy} />
      </KeyboardAvoidingView>
    </Screen>
  );
}
