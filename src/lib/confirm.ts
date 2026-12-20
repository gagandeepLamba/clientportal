import { Alert, Platform } from 'react-native';

/** Native alert on iOS / Android, window.confirm on the web preview (where Alert.alert does nothing). */
export function confirmAction(title: string, message: string, okLabel: string, onOk: () => void, destructive = true) {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onOk(); return; }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: okLabel, style: destructive ? 'destructive' : 'default', onPress: onOk }]);
}
