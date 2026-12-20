import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

// App content is hidden in the app switcher (spec section 4): a cover is shown the moment the app leaves the foreground, and on Android the
// window is flagged secure so the recents thumbnail and screenshots are blank.
export function usePrivacyShield() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setHidden(s !== 'active'));
    if (Platform.OS === 'android') import('expo-screen-capture').then((m) => m.preventScreenCaptureAsync()).catch(() => undefined);
    return () => sub.remove();
  }, []);
  return hidden;
}
