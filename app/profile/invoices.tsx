import React from 'react';
import { Linking, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { API_URL } from '@/config';
import { api, type InvoiceItem } from '@/api/client';
import { Card, Empty, ErrorState, Loading, Pill, Screen, ScreenTitle, SmallButton, Txt, useToast } from '@/components/ui';
import { useApi } from '@/hooks/useApi';
import { money, shortDate } from '@/lib/format';
import { colors } from '@/theme';

type Data = { items: InvoiceItem[]; balanceDue: number; receipts: InvoiceItem[] };

// Invoices and receipts come live from CRM Accounts. The PDF is fetched with the session and opened without being saved to Files or Photos.
async function openPdf(kind: 'invoices' | 'receipts', id: number) {
  const res = await api<Response>(`/${kind}/${id}/pdf`, { raw: true });
  if (!res.ok) throw new Error('Could not open the PDF');
  const blob = await res.blob();
  if (Platform.OS === 'web') { window.open(URL.createObjectURL(blob), '_blank'); return; }
  const reader = new FileReader();
  const dataUri: string = await new Promise((ok, no) => { reader.onload = () => ok(String(reader.result)); reader.onerror = no; reader.readAsDataURL(blob); });
  await WebBrowser.openBrowserAsync(dataUri).catch(() => Linking.openURL(`${API_URL}`));
}

export default function Invoices() {
  const router = useRouter(); const toast = useToast();
  const { data, error, loading, reload } = useApi<Data>('/invoices');
  const open = (k: 'invoices' | 'receipts', id: number) => void openPdf(k, id).catch(() => toast('Could not open the PDF'));
  return (
    <Screen>
      <ScreenTitle title="Invoices and receipts" back={() => router.back()} />
      {loading && <Loading />}
      {error && !data && <ErrorState message={error.message} onRetry={reload} />}
      {data && (
        <>
          <Card style={{ gap: 4 }}><Txt v="tiny" color={colors.muted}>Balance due</Txt><Txt v="h2" testID="balance-due">{money(data.balanceDue)}</Txt></Card>
          {!data.items.length && <Empty icon="file-text" text="Your invoices will appear here." />}
          {data.items.map((i) => (
            <Card key={i.id} testID={`invoice-${i.number}`} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt v="small" bold>{i.number}</Txt><Pill label={i.statusLabel} bg={i.paid ? colors.greenTint : colors.amberTint} fg={i.paid ? colors.green : colors.amber} /></View>
              <Txt v="tiny" color={colors.muted}>{i.service || 'Service'} · {shortDate(i.date, true)}{i.dueDate && !i.paid ? ` · due ${shortDate(i.dueDate, true)}` : ''}</Txt>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Txt v="small">{money(i.total, i.currency)}{i.balanceDue > 0 ? <Txt v="small" color={colors.red}>  ·  {money(i.balanceDue, i.currency)} due</Txt> : null}</Txt>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <SmallButton title="Invoice" onPress={() => open('invoices', i.id)} />
                  {i.received > 0 && <SmallButton title="Receipt" kind="red" onPress={() => open('receipts', i.id)} />}
                </View>
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
