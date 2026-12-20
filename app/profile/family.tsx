import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { confirmAction } from '@/lib/confirm';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { api, ApiError, type FamilyMember } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Banner, Button, Card, Empty, Field, Loading, Pills, Screen, ScreenTitle, Txt, useToast } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { validIsoDate } from '@/lib/format';
import { colors } from '@/theme';

const RELATIONS = ['Spouse / partner', 'Child', 'Parent', 'Sibling', 'Other'];

export default function Family() {
  const router = useRouter(); const toast = useToast(); const { refreshMe } = useAuth();
  const { data, loading, refetch } = useApi<{ family: FamilyMember[] }>('/family');
  const [editing, setEditing] = useState<FamilyMember | 'new' | null>(null);
  const [name, setName] = useState(''); const [rel, setRel] = useState<string | null>(null); const [dob, setDob] = useState(''); const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const open = (m: FamilyMember | 'new') => { setEditing(m); setError(null); setName(m === 'new' ? '' : m.fullName); setRel(m === 'new' ? null : m.relationship); setDob(m === 'new' ? '' : m.dob || ''); setEmail(m === 'new' ? '' : m.email || ''); };
  const save = async () => {
    if (dob && !validIsoDate(dob)) { setError('Date of birth must look like 1990-05-21.'); return; }
    setBusy(true); setError(null);
    try {
      const body = { fullName: name, relationship: rel, dob: dob || null, email: email || null };
      if (editing === 'new') await api('/family', { body }); else await api(`/family/${(editing as FamilyMember).id}`, { method: 'PATCH', body });
      setEditing(null); toast('Saved'); await refetch(); await refreshMe();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save.'); } finally { setBusy(false); }
  };
  const remove = (m: FamilyMember) => confirmAction('Remove family member?', m.fullName, 'Remove', async () => { await api(`/family/${m.id}`, { method: 'DELETE' }).catch(() => undefined); await refetch(); await refreshMe(); });

  return (
    <Screen>
      <ScreenTitle title="Family members" back={() => router.back()} />
      {loading && <Loading />}
      {data && !data.family.length && !editing && <Empty icon="users" text="Save family members here so you can request services for them in one tap." />}
      {!editing && (data?.family || []).map((m) => (
        <Card key={m.id} testID={`family-${m.id}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}><Txt v="small" bold>{m.fullName}</Txt><Txt v="tiny" color={colors.muted}>{m.relationship}{m.dob ? ` · born ${m.dob}` : ''}</Txt></View>
          <Pressable accessibilityLabel="Edit" onPress={() => open(m)} style={{ padding: 8 }}><Feather name="edit-2" size={17} color={colors.ink} /></Pressable>
          <Pressable accessibilityLabel="Remove" onPress={() => remove(m)} style={{ padding: 8 }}><Feather name="trash-2" size={17} color={colors.red} /></Pressable>
        </Card>
      ))}
      {editing ? (
        <Card style={{ gap: 12 }}>
          <Field testID="family-name" label="Full name" value={name} onChangeText={setName} />
          <Pills value={rel} onChange={setRel} options={RELATIONS.map((r) => ({ key: r, label: r }))} />
          <Field label="Date of birth (optional)" value={dob} onChangeText={setDob} placeholder="YYYY-MM-DD" autoCapitalize="none" />
          <Field label="Email (optional)" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          {error && <Banner tone="error">{error}</Banner>}
          <Button testID="save-family" title="Save" onPress={save} loading={busy} /><Button title="Cancel" kind="ghost" onPress={() => setEditing(null)} />
        </Card>
      ) : <Button testID="add-family" title="Add a family member" icon="plus" onPress={() => open('new')} />}
    </Screen>
  );
}
