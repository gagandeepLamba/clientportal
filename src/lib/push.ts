import { Platform } from 'react-native';
import { api } from '@/api/client';
import { EAS_PROJECT_ID } from '@/config';
import { secure } from '@/lib/secure';

// Push (spec 3.4): Expo's push service delivers through FCM (Android) and APNs (iOS). The token is registered with the CRM, which queues
// the events (checklist unlocked, document rejected / approved, stage change, expiry, instalment, request answered).
const TOKEN_KEY = 'cmg.pushToken';

export async function setupNotifications() {
  if (Platform.OS === 'web') return;
  const Notifications = await import('expo-notifications');
  Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'CMG updates', importance: Notifications.AndroidImportance.HIGH, lightColor: '#D52B1E' });
}

export async function pushStatus(): Promise<'granted' | 'denied' | 'undetermined' | 'unsupported'> {
  if (Platform.OS === 'web') return 'unsupported';
  const N = await import('expo-notifications');
  return (await N.getPermissionsAsync()).status as 'granted' | 'denied' | 'undetermined';
}

export async function registerForPush(ask = true): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const [Device, N] = await Promise.all([import('expo-device'), import('expo-notifications')]);
  if (!Device.isDevice) return false;
  let { status } = await N.getPermissionsAsync();
  if (status !== 'granted' && ask) status = (await N.requestPermissionsAsync()).status;
  if (status !== 'granted') return false;
  try {
    const token = (await N.getExpoPushTokenAsync(EAS_PROJECT_ID ? { projectId: EAS_PROJECT_ID } : undefined)).data;
    await api('/devices', { method: 'POST', body: { token, platform: Platform.OS, appVersion: '1.0.0' } });
    await secure.set(TOKEN_KEY, token);
    return true;
  } catch { return false; }
}

export async function unregisterPush() {
  const token = await secure.get(TOKEN_KEY);
  if (!token) return;
  await api('/devices', { method: 'DELETE', body: { token } }).catch(() => undefined);
  await secure.remove(TOKEN_KEY);
}
