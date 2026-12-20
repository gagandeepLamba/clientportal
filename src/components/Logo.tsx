import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Txt } from '@/components/ui';
import { colors } from '@/theme';

// Simple maple-leaf mark. Replace with the artwork from the CMG brand files before store submission.
export function Leaf({ size = 36, color = colors.red }: { size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path fill={color} d="M12 1l2.2 4.4 2.6-1-.9 5.2 3.2-2.1.7 2.6 2.1-.2-.8 3.1 1.8 1.2-5.3 4.1.5 1.7-5.4-.5V23h-1.3v-3.8l-5.4.5.5-1.7L2.1 13.9l1.8-1.2-.8-3.1 2.1.2.7-2.6 3.2 2.1-.9-5.2 2.6 1z" /></Svg>;
}
export function Wordmark({ size = 52 }: { size?: number }) {
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Leaf size={size} />
      <Txt v="h3" style={{ letterSpacing: 1.5 }}>COMMONWEALTH</Txt>
      <Txt v="tiny" color={colors.muted} style={{ letterSpacing: 3, marginTop: -6 }}>MIGRATION GROUP</Txt>
    </View>
  );
}
