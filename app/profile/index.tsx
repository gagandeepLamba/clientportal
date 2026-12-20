import React from 'react';
import { Share, View } from 'react-native';
import { confirmAction } from '@/lib/confirm';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '@/auth/AuthContext';
import { Avatar, Button, Card, Pill, Row, Screen, ScreenTitle, Txt } from '@/components/ui';
import { colors } from '@/theme';

export default function Profile() {
  const router = useRouter(); const { me, signOut } = useAuth();
  if (!me) return null;
  const go = (p: string) => () => router.push(p as never);
  // Share CMG follows CICC s. 44 (registered name, no guarantees) and s. 45 (no testimonials without written approval). No referral rewards until the RCIC confirms.
  const share = () => Share.share({ message: 'Commonwealth Migration Group Inc. is a Canadian immigration consulting firm. Learn more at https://www.commonwealthmigration.ca' });
  return (
    <Screen>
      <ScreenTitle title="Profile" back={() => router.back()} />
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar text={me.initials} size={52} />
        <View style={{ flex: 1 }}><Txt v="h3" testID="profile-name">{me.name}</Txt><Txt v="tiny" color={colors.muted}>Client ID {me.clientCode}{me.since ? ` · since ${me.since.slice(0, 4)}` : ''}</Txt></View>
        <Pill label="Edit" bg="#F0EDEA" fg={colors.ink} />
      </Card>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Row testID="row-personal" icon="user" label="Personal details" onPress={go('/profile/personal')} />
        <Row testID="row-family" icon="users" label="Family members" onPress={go('/profile/family')} right={<Txt v="small" color={colors.muted}>{me.familyCount}</Txt>} />
        <Row testID="row-invoices" icon="file-text" label="Invoices and receipts" onPress={go('/profile/invoices')} right={me.invoicesDue > 0 ? <Pill label={`${me.invoicesDue} due`} bg={colors.redTint} fg={colors.red} /> : undefined} />
        <Row testID="row-agreements" icon="edit-3" label="Signed agreements" onPress={go('/profile/agreements')} />
        <Row testID="row-notifications" icon="bell" label="Notifications and reminders" onPress={go('/profile/notifications')} />
        <Row testID="row-security" icon="shield" label="Security, Face ID and password" onPress={go('/profile/security')} />
      </Card>
      <View style={{ backgroundColor: colors.red, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Feather name="share-2" size={22} color="#fff" />
        <View style={{ flex: 1 }}><Txt v="small" bold color="#fff">Know someone moving to Canada?</Txt><Txt v="tiny" color="#fff">Share CMG with family and friends</Txt></View>
        <Button title="Share" kind="light" onPress={share} style={{ minHeight: 38, paddingHorizontal: 14 }} />
      </View>
      <Button testID="sign-out" title="Sign out" kind="outline" onPress={() => confirmAction('Sign out?', 'Saved files are cleared from this phone. You will need your password next time.', 'Sign out', () => void signOut())} />
    </Screen>
  );
}
