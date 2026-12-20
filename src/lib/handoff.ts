import { Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { Me } from '@/api/client';
import { handOff } from '@/lib/whatsapp';
import { trackEvent } from '@/lib/analytics';

/** Opens the client's WhatsApp group (or the operations chat), copying a ready message first when there is one. Returns the toast to show. */
export async function openWhatsApp(me: Me, fileNumber: string, message?: string): Promise<string | null> {
  const action = handOff(me.whatsapp, fileNumber, me.name, message);
  if (action.kind === 'none') return action.toast;
  if (action.copy) await Clipboard.setStringAsync(action.copy);
  trackEvent('whatsapp_opened', { kind: action.kind });
  await Linking.openURL(action.url).catch(() => undefined);
  return action.toast;
}
