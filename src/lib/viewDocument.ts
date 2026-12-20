import * as WebBrowser from 'expo-web-browser';
import { api } from '@/api/client';

/** Opens an approved / submitted document through a signed link that works for five minutes (spec section 4). Nothing is saved on the phone. */
export async function viewDocument(id: string) {
  const link = await api<{ url: string }>(`/documents/${id}/link`);
  await WebBrowser.openBrowserAsync(link.url);
}
