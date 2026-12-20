import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Tokens live in the Keychain / Keystore. The web build (used for previews only) falls back to sessionStorage.
export const secure = {
  async get(key: string) { return Platform.OS === 'web' ? (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(key) : null) : SecureStore.getItemAsync(key); },
  async set(key: string, value: string) { if (Platform.OS === 'web') { if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, value); return; } await SecureStore.setItemAsync(key, value); },
  async remove(key: string) { if (Platform.OS === 'web') { if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key); return; } await SecureStore.deleteItemAsync(key); },
};
