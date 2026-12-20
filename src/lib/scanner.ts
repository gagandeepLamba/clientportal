import { Platform } from 'react-native';
import type { Page } from '@/lib/pdf';

// Scanner (spec 3.1): Apple VisionKit document camera on iOS, Google ML Kit document scanner on Android (both through
// react-native-document-scanner-plugin; needs a development build, not Expo Go). Auto-crop and multi-page come from the system scanner.
// On the web preview and in Expo Go the normal camera / photo picker is used instead.
export async function scanPages(): Promise<Page[]> {
  if (Platform.OS !== 'web') {
    try {
      const mod = await import('react-native-document-scanner-plugin');
      const Scanner = (mod as { default: { scanDocument: (o: object) => Promise<{ scannedImages?: string[]; status?: string }> } }).default;
      const result = await Scanner.scanDocument({ maxNumDocuments: 12, croppedImageQuality: 90 });
      return (result.scannedImages || []).map((uri, i) => ({ uri, kind: 'image' as const, name: `scan-${i + 1}.jpg`, mime: 'image/jpeg' }));
    } catch (error) {
      if (String((error as Error)?.message || '').match(/cancel/i)) return [];
      // Scanner module missing (Expo Go): fall through to the camera.
    }
  }
  const ImagePicker = await import('expo-image-picker');
  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('Allow camera access in Settings to scan documents.');
  }
  const res = Platform.OS === 'web'
    ? await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 0.85 })
    : await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 });
  if (res.canceled) return [];
  return res.assets.map((a, i) => ({ uri: a.uri, kind: 'image' as const, name: a.fileName || `scan-${i + 1}.jpg`, mime: a.mimeType || 'image/jpeg', size: a.fileSize }));
}

export async function pickFile(): Promise<Page[]> {
  const DocumentPicker = await import('expo-document-picker');
  // copyToCacheDirectory keeps the file in the app cache (never in the phone's Files or Photos).
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'], copyToCacheDirectory: true, multiple: true });
  if (res.canceled) return [];
  return res.assets.map((a) => ({ uri: a.uri, kind: a.mimeType === 'application/pdf' ? 'pdf' as const : 'image' as const, name: a.name, mime: a.mimeType || 'application/octet-stream', size: a.size }));
}
