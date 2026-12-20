import React from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Txt } from '@/components/ui';
import { colors } from '@/theme';

// PIPEDA: what is collected, why, and who sees it (spec section 4).
export function PrivacyNotice() {
  const rows: [string, string][] = [
    ['What we collect', 'Your profile, your immigration documents, payment records and the messages you send us.'],
    ['Why', 'To run your immigration file and keep you updated on it.'],
    ['Who sees it', 'Only the CMG staff assigned to your file. Every view is logged. Files are stored in Canada and encrypted.'],
  ];
  return (
    <View style={{ backgroundColor: colors.bg, borderRadius: 12, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Feather name="shield" size={16} color={colors.red} /><Txt v="small" bold>Your privacy</Txt></View>
      {rows.map(([h, t]) => <View key={h}><Txt v="small" bold>{h}</Txt><Txt v="small" color={colors.muted}>{t}</Txt></View>)}
    </View>
  );
}
