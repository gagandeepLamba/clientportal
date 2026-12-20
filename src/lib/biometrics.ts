import { Platform } from 'react-native';
import { secure } from '@/lib/secure';

const FLAG = 'cmg.biometric';
export async function biometricAvailable() {
  if (Platform.OS === 'web') return false;
  const LA = await import('expo-local-authentication');
  return (await LA.hasHardwareAsync()) && (await LA.isEnrolledAsync());
}
export async function biometricLabel() {
  if (Platform.OS === 'web') return 'Face ID';
  const LA = await import('expo-local-authentication');
  const types = await LA.supportedAuthenticationTypesAsync();
  return types.includes(LA.AuthenticationType.FACIAL_RECOGNITION) ? 'Face ID' : 'fingerprint';
}
export const biometricEnabled = async () => (await secure.get(FLAG)) === '1';
export const setBiometricEnabled = (on: boolean) => (on ? secure.set(FLAG, '1') : secure.remove(FLAG));
export async function unlockWithBiometrics(reason = 'Open your CMG file'): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  const LA = await import('expo-local-authentication');
  const res = await LA.authenticateAsync({ promptMessage: reason, cancelLabel: 'Use password', disableDeviceFallback: false });
  return res.success;
}
