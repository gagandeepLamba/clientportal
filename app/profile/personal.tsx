import React, { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { api, ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Banner, Button, Card, Field, Loading, Screen, ScreenTitle, Txt, useToast } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { colors } from '@/theme';

type Details = { details: { firstName: string; lastName: string; email: string; phone: string; dob: string | null; nationality: string | null; address: string | null } };
type Field_ = 'name' | 'email' | 'phone';

// Name, email and phone can be changed here (same rules as the web portal: one change at a time, duplicates refused, every change logged).
export default function Personal() {
  const router = useRouter(); const toast = useToast(); const { refreshMe } = useAuth();
  const { data, loading, refetch } = useApi<Details>('/profile');
  const [fname, setFname] = useState(''); const [lname, setLname] = useState(''); const [email, setEmail] = useState(''); const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState<Field_ | null>(null); const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (data) { setFname(data.details.firstName); setLname(data.details.lastName); setEmail(data.details.email); setPhone(data.details.phone); } }, [data]);
  const save = async (field: Field_) => {
    setBusy(field); setError(null);
    try {
      await api('/profile', { method: 'PATCH', body: field === 'name' ? { field, fname, lname } : field === 'email' ? { field, email } : { field, phone } });
      toast('Saved'); await refetch(); await refreshMe();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save.'); } finally { setBusy(null); }
  };
  const d = data?.details;
  return (
    <Screen>
      <ScreenTitle title="Personal details" back={() => router.back()} />
      {loading && <Loading />}
      {d && (
        <>
          {error && <Banner tone="error">{error}</Banner>}
          <Card style={{ gap: 12 }}>
            <Field label="First name" value={fname} onChangeText={setFname} /><Field label="Last name" value={lname} onChangeText={setLname} />
            <Button title="Save name" kind="outline" loading={busy === 'name'} disabled={fname === d.firstName && lname === d.lastName} onPress={() => save('name')} />
          </Card>
          <Card style={{ gap: 12 }}><Field label="Email (your sign-in)" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" /><Button title="Save email" kind="outline" loading={busy === 'email'} disabled={email === d.email} onPress={() => save('email')} /></Card>
          <Card style={{ gap: 12 }}><Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" /><Button title="Save phone" kind="outline" loading={busy === 'phone'} disabled={phone === d.phone} onPress={() => save('phone')} /></Card>
          <Card style={{ gap: 4 }}>
            {d.dob ? <Txt v="small">Date of birth: {d.dob}</Txt> : null}{d.nationality ? <Txt v="small">Nationality: {d.nationality}</Txt> : null}
            <Txt v="tiny" color={colors.muted}>To change your date of birth, nationality or passport details, ask your case officer.</Txt>
          </Card>
        </>
      )}
    </Screen>
  );
}
