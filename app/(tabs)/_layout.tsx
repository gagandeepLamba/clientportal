import React from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { Tabs, TabList, TabTrigger, TabSlot } from 'expo-router/ui';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Txt } from '@/components/ui';
import { colors, MIN_TAP } from '@/theme';

// Five tabs: Home · Documents · Request (centre, red) · Services · Chat. Profile opens from the avatar on Home.
type ButtonProps = PressableProps & { isFocused?: boolean; label: string; icon: keyof typeof Feather.glyphMap; centre?: boolean; id: string };
function TabButton({ isFocused, label, icon, centre, id, ...rest }: ButtonProps) {
  return (
    <Pressable {...rest} testID={`tab-${id}`} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: !!isFocused }} style={styles.item}>
      {centre ? <View style={styles.fab}><Feather name="plus" size={26} color="#fff" /></View> : <Feather name={icon} size={21} color={isFocused ? colors.red : colors.muted} />}
      <Txt v="tiny" bold={!!isFocused} color={isFocused || centre ? colors.red : colors.muted} style={centre ? { marginTop: 2 } : undefined}>{label}</Txt>
    </Pressable>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs style={{ flex: 1 }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <TabTrigger name="index" href="/" asChild><TabButton id="index" label="Home" icon="home" /></TabTrigger>
        <TabTrigger name="documents" href="/documents" asChild><TabButton id="documents" label="Documents" icon="file-text" /></TabTrigger>
        <TabTrigger name="request" href="/request" asChild><TabButton id="request" label="Request" icon="plus" centre /></TabTrigger>
        <TabTrigger name="services" href="/services" asChild><TabButton id="services" label="Services" icon="briefcase" /></TabTrigger>
        <TabTrigger name="chat" href="/chat" asChild><TabButton id="chat" label="Chat" icon="message-circle" /></TabTrigger>
      </TabList>
    </Tabs>
  );
}
const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 6, alignItems: 'flex-end' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', minHeight: MIN_TAP + 8, gap: 2 },
  fab: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', marginTop: -26, shadowColor: colors.red, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
});
