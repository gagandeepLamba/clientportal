# CMG Client App (iOS + Android)

React Native (Expo, expo-router, TypeScript) front end for the client portal that already runs in the CRM (cmgsales.ca).
Same accounts, checklists, payments and documents: everything on screen is read live from `/api/app/*` in the CRM repo (`cmg-next-ca`).
Spec: "CMG Client App Developer Spec" v1.0 (16 Dec 2026).

## Run
```bash
npm install
cp .env.example .env          # EXPO_PUBLIC_API_URL = the CRM base URL
npx expo start                # Expo Go: everything except the document scanner (falls back to the camera)
npx expo run:ios | run:android  # development build: VisionKit / ML Kit scanner, Face ID, push
npm run typecheck && npm test
```
Web preview (no native modules): `EXPO_PUBLIC_API_URL=<same-origin proxy> npx expo export -p web`. The CRM sends no CORS headers (a phone does not need them), so serve the export behind a proxy that forwards `/api`.

## Before store submission
1. `app.json`: replace `extra.eas.projectId` (EAS project, needed for push tokens), add icon / splash from the CMG brand files, set the real privacy URL.
2. Push goes through Expo's push service (FCM on Android, APNs on iOS): upload the FCM key and APNs key in EAS.
3. Apple Developer and Google Play accounts in the name of Commonwealth Migration Group Inc. (spec section 9).

## Where things are
`app/` screens (sign-in, set-password, consent, 5 tabs, upload modal, profile/*) · `src/api/client.ts` API + token refresh · `src/auth/` session, Face ID, lock ·
`src/lib/whatsapp.ts` hand-off rules · `src/lib/pdf.ts` scan pages merged to one PDF · `src/lib/privacy.ts` app-switcher cover · `tests/` unit tests.
