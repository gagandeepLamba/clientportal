import Constants from 'expo-constants';
const extra = (Constants.expoConfig?.extra || {}) as { apiUrl?: string; privacyUrl?: string; eas?: { projectId?: string } };
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || extra.apiUrl || 'https://www.cmgsales.ca').replace(/\/$/, '');
export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL || extra.privacyUrl || '';
export const EAS_PROJECT_ID = extra.eas?.projectId && !extra.eas.projectId.startsWith('REPLACE') ? extra.eas.projectId : undefined;
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
