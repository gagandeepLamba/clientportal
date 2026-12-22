import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, font, MIN_TAP, radius } from '@/theme';
import type { Chip as ChipKey } from '@/api/client';

type TxtProps = { children?: React.ReactNode; style?: TextStyle | TextStyle[]; v?: 'title' | 'h2' | 'h3' | 'body' | 'small' | 'tiny' | 'kicker'; color?: string; bold?: boolean; numberOfLines?: number; onPress?: () => void; testID?: string };
const sizes = { title: [26, 'bold'], h2: [20, 'semi'], h3: [15, 'semi'], body: [14, 'regular'], small: [12.5, 'regular'], tiny: [11, 'regular'], kicker: [10.5, 'medium'] } as const;
export function Txt({ children, style, v = 'body', color = colors.ink, bold, numberOfLines, onPress, testID }: TxtProps) {
  const [size, weight] = sizes[v];
  return <Text testID={testID} onPress={onPress} numberOfLines={numberOfLines} style={[{ fontFamily: bold ? font.semi : font[weight], fontSize: size, color, lineHeight: Math.round(size * 1.45) }, v === 'kicker' && { letterSpacing: 0.8, textTransform: 'uppercase' }, style as TextStyle]}>{children}</Text>;
}

export function Button({ title, onPress, kind = 'primary', loading, disabled, icon, style, testID }: { title: string; onPress: () => void; kind?: 'primary' | 'dark' | 'outline' | 'ghost' | 'whatsapp' | 'light'; loading?: boolean; disabled?: boolean; icon?: keyof typeof Feather.glyphMap; style?: ViewStyle; testID?: string }) {
  const bg = { primary: colors.red, dark: colors.ink, outline: 'transparent', ghost: 'transparent', whatsapp: colors.whatsapp, light: '#FFFFFF' }[kind];
  const fg = { primary: '#fff', dark: '#fff', outline: colors.ink, ghost: colors.red, whatsapp: '#fff', light: colors.red }[kind];
  return (
    <Pressable testID={testID} accessibilityRole="button" disabled={disabled || loading} onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1, borderColor: kind === 'outline' ? colors.line : 'transparent', borderWidth: kind === 'outline' ? 1.5 : 0 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{icon && <Feather name={icon} size={16} color={fg} />}<Txt v="body" bold color={fg}>{title}</Txt></View>}
    </Pressable>
  );
}
export function SmallButton({ title, onPress, kind = 'dark', testID }: { title: string; onPress: () => void; kind?: 'dark' | 'red'; testID?: string }) {
  return <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={[s.small, { backgroundColor: kind === 'red' ? colors.red : colors.ink }]}><Txt v="small" bold color="#fff">{title}</Txt></Pressable>;
}

export function Card({ children, style, onPress, testID }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; onPress?: () => void; testID?: string }) {
  const Wrapper = onPress ? Pressable : View;
  return <Wrapper testID={testID} onPress={onPress} style={[s.card, style as ViewStyle]}>{children}</Wrapper>;
}

const chipStyle: Record<ChipKey, [string, string]> = {
  action_needed: [colors.redTint, colors.red], in_progress: [colors.blueTint, colors.blue], with_ircc: [colors.blueTint, colors.blue], approved: [colors.greenTint, colors.green],
  refused: [colors.redTint, colors.red], closed: ['#EEEBE8', colors.muted], on_hold: [colors.amberTint, colors.amber], payment_due: [colors.amberTint, colors.amber],
};
export function StatusChip({ chip, label }: { chip: ChipKey; label: string }) {
  const [bg, fg] = chipStyle[chip] || chipStyle.in_progress;
  return <View style={[s.chip, { backgroundColor: bg }]}><Txt v="tiny" bold color={fg}>{label}</Txt></View>;
}
export function Pill({ label, bg, fg }: { label: string; bg: string; fg: string }) { return <View style={[s.chip, { backgroundColor: bg }]}><Txt v="tiny" bold color={fg}>{label}</Txt></View>; }

/** 5-step file progress: filled segments for the steps reached. */
export function StepBar({ step, count = 5, onDark }: { step: number; count?: number; onDark?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }} accessibilityLabel={`Step ${step} of ${count}`}>
      {Array.from({ length: count }, (_, i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? (onDark ? '#fff' : colors.red) : onDark ? 'rgba(255,255,255,0.35)' : '#E4E0DD' }} />)}
    </View>
  );
}
export function Bar({ pct }: { pct: number }) {
  return <View style={{ height: 6, borderRadius: 3, backgroundColor: '#E4E0DD', overflow: 'hidden' }}><View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: 6, backgroundColor: colors.green }} /></View>;
}

export function Avatar({ text, size = 36, dark = true }: { text: string; size?: number; dark?: boolean }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: dark ? colors.ink : colors.red, alignItems: 'center', justifyContent: 'center' }}><Txt v="small" bold color="#fff">{text}</Txt></View>;
}

export function IconTile({ icon, tint = colors.redTint, color = colors.red, size = 36 }: { icon: keyof typeof Feather.glyphMap; tint?: string; color?: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: 10, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}><Feather name={icon} size={size * 0.5} color={color} /></View>;
}

export function Field({ label, error, ...input }: TextInputProps & { label: string; error?: string | null }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt v="small" bold>{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor="#A8A3A0" {...input} style={[s.input, error ? { borderColor: colors.red } : null, input.style]} />
      {error ? <Txt v="small" color={colors.red}>{error}</Txt> : null}
    </View>
  );
}

export function Banner({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'error' | 'ok'; children: React.ReactNode }) {
  const [bg, fg, icon] = { info: [colors.blueTint, colors.blue, 'info'], warn: [colors.amberTint, colors.amber, 'alert-triangle'], error: [colors.redTint, colors.red, 'alert-circle'], ok: [colors.greenTint, colors.green, 'check-circle'] }[tone] as [string, string, keyof typeof Feather.glyphMap];
  return <View style={[s.banner, { backgroundColor: bg }]}><Feather name={icon} size={16} color={fg} style={{ marginTop: 2 }} /><View style={{ flex: 1 }}><Txt v="small" color={fg}>{children}</Txt></View></View>;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { key: T; label: string }[]; onChange: (k: T) => void }) {
  return (
    <View style={s.segmented}>
      {options.map((o) => (
        <Pressable key={o.key} accessibilityRole="tab" accessibilityState={{ selected: value === o.key }} onPress={() => onChange(o.key)} style={[s.segment, value === o.key && { backgroundColor: '#fff' }]}>
          <Txt v="small" bold color={value === o.key ? colors.ink : colors.muted}>{o.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

export function Pills<T extends string>({ value, options, onChange }: { value: T | null; options: { key: T; label: string }[]; onChange: (k: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Pressable key={o.key} accessibilityRole="button" accessibilityState={{ selected: value === o.key }} onPress={() => onChange(o.key)} style={[s.pill, value === o.key && { backgroundColor: colors.ink, borderColor: colors.ink }]}>
          <Txt v="small" color={value === o.key ? '#fff' : colors.ink}>{o.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

export function Screen({ children, onRefresh, refreshing, scroll = true, pad = true, bottomPad = 100 }: { children: React.ReactNode; onRefresh?: () => void; refreshing?: boolean; scroll?: boolean; pad?: boolean; bottomPad?: number }) {
  const inner = pad ? { padding: 20, gap: 16, paddingBottom: bottomPad } : { paddingBottom: bottomPad };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      {scroll ? <ScrollView contentContainerStyle={inner} keyboardShouldPersistTaps="handled" refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.red} /> : undefined}>{children}</ScrollView> : <View style={[{ flex: 1 }, pad && { padding: 20 }]}>{children}</View>}
    </SafeAreaView>
  );
}

export function Loading() { return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={colors.red} /></View>; }
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <Card style={{ alignItems: 'center', gap: 10, padding: 24 }}><Feather name="wifi-off" size={22} color={colors.muted} /><Txt v="small" color={colors.muted} style={{ textAlign: 'center' }}>{message}</Txt>{onRetry && <Button title="Try again" kind="outline" onPress={onRetry} style={{ alignSelf: 'stretch' }} />}</Card>;
}
export function Empty({ icon = 'inbox', text }: { icon?: keyof typeof Feather.glyphMap; text: string }) {
  return <View style={{ alignItems: 'center', gap: 8, padding: 28 }}><Feather name={icon} size={24} color={colors.muted} /><Txt v="small" color={colors.muted} style={{ textAlign: 'center' }}>{text}</Txt></View>;
}

export function ScreenTitle({ title, right, back }: { title: string; right?: React.ReactNode; back?: () => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: MIN_TAP }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>{back && <Pressable accessibilityLabel="Back" onPress={back} hitSlop={10} style={{ width: MIN_TAP, height: MIN_TAP, justifyContent: 'center' }}><Feather name="chevron-left" size={24} color={colors.ink} /></Pressable>}<Txt v="h2">{title}</Txt></View>{right}</View>;
}

export function Row({ icon, label, right, onPress, danger, testID }: { icon: keyof typeof Feather.glyphMap; label: string; right?: React.ReactNode; onPress?: () => void; danger?: boolean; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={s.row}>
      <Feather name={icon} size={17} color={danger ? colors.red : colors.ink} />
      <Txt v="body" style={{ flex: 1 }} color={danger ? colors.red : colors.ink}>{label}</Txt>
      {right}
      {onPress && <Feather name="chevron-right" size={17} color="#B8B3AF" />}
    </Pressable>
  );
}

// ---------- toast ----------
const ToastCtx = createContext<(message: string) => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState('');
  const opacity = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const show = useCallback((m: string) => {
    setMessage(m);
    Animated.sequence([Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }), Animated.delay(2600), Animated.timing(opacity, { toValue: 0, duration: 240, useNativeDriver: true })]).start();
  }, [opacity]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <Animated.View pointerEvents="none" style={[s.toast, { opacity, bottom: insets.bottom + 96 }]}><Txt v="small" color="#fff" testID="toast">{message}</Txt></Animated.View>
    </ToastCtx.Provider>
  );
}

const s = StyleSheet.create({
  button: { minHeight: 48, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  small: { minHeight: 34, minWidth: 60, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: 16, borderWidth: 1, borderColor: colors.line },
  chip: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.chip, alignSelf: 'flex-start' },
  input: { minHeight: 48, borderRadius: radius.button, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#fff', paddingHorizontal: 14, fontFamily: font.regular, fontSize: 14, color: colors.ink },
  banner: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12 },
  segmented: { flexDirection: 'row', backgroundColor: '#ECE9E6', borderRadius: 12, padding: 3 },
  segment: { flex: 1, minHeight: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 34, paddingHorizontal: 14, borderRadius: radius.chip, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: MIN_TAP + 6, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: colors.ink, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, maxWidth: '88%' },
});

/** A case officer note (spec 22 Dec 2026): open = text #D80621 on #FDF1F2 with a 4 px red left border and a bold heading with a warning icon;
 *  resolved = grey and labelled "Resolved". The whole note is shown, never shortened, in body-size text. */
export function CaseNoteBox({ note, testID }: { note: { body: string; status: 'open' | 'resolved'; officer: string; createdLabel: string | null }; testID?: string }) {
  if (note.status === 'resolved') {
    return (
      <View testID={testID} style={{ backgroundColor: '#F3F4F6', borderLeftWidth: 4, borderLeftColor: '#9CA3AF', borderTopRightRadius: 8, borderBottomRightRadius: 8, padding: 10 }}>
        <Text style={{ fontSize: 14, color: '#4B5563' }}><Text style={{ fontWeight: '700' }}>Resolved</Text> · {note.body}</Text>
      </View>
    );
  }
  return (
    <View testID={testID} accessibilityRole="alert" style={{ backgroundColor: '#FDF1F2', borderLeftWidth: 4, borderLeftColor: '#D80621', borderTopRightRadius: 8, borderBottomRightRadius: 8, padding: 10, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Feather name="alert-triangle" size={16} color="#D80621" /><Text style={{ fontSize: 14, fontWeight: '700', color: '#D80621' }}>Note from your case officer</Text></View>
      <Text style={{ fontSize: 14, color: '#D80621' }}>{note.body}</Text>
      <Text style={{ fontSize: 12, color: '#6B7280' }}>{note.officer}{note.createdLabel ? ` · ${note.createdLabel}` : ''}</Text>
    </View>
  );
}
