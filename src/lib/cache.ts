import { Platform } from 'react-native';

/** Sign-out and every successful send: nothing a client scanned or picked stays on the phone (spec section 4). */
export async function clearLocalFiles() {
  if (Platform.OS === 'web') return;
  try {
    const FS = await import('expo-file-system/legacy');
    for (const dir of [FS.cacheDirectory, FS.documentDirectory]) {
      if (!dir) continue;
      for (const name of await FS.readDirectoryAsync(dir).catch(() => [] as string[])) {
        if (/^(Camera|ImagePicker|DocumentPicker|scan|pdf|tmp)/i.test(name) || /\.(pdf|jpe?g|png)$/i.test(name)) await FS.deleteAsync(`${dir}${name}`, { idempotent: true }).catch(() => undefined);
      }
    }
  } catch { /* nothing to clear */ }
}
export async function deleteLocal(uris: string[]) {
  if (Platform.OS === 'web') return;
  const FS = await import('expo-file-system/legacy');
  await Promise.all(uris.map((u) => FS.deleteAsync(u, { idempotent: true }).catch(() => undefined)));
}
