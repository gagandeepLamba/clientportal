// Screen views and funnel events only, never document content or personal data (spec section 5).
export type FunnelEvent = 'upload_started' | 'upload_completed' | 'request_sent' | 'whatsapp_opened' | 'sign_in' | 'sign_out';
type Sink = (name: string, props?: Record<string, string | number | boolean>) => void;
let sink: Sink = (name, props) => { if (__DEV__) console.log('[analytics]', name, props || ''); };
export const setAnalyticsSink = (s: Sink) => { sink = s; };
export const trackScreen = (screen: string) => sink('screen_view', { screen });
export const trackEvent = (event: FunnelEvent, props?: Record<string, string | number | boolean>) => sink(event, props);
