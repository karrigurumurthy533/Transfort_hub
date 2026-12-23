# Srirangam Logistics Mobile App

Expo React Native driver app using Expo Router and a feature-based source layout.

## Run locally

1. Install Node.js 22.13 or newer and npm.
2. Install dependencies with `npm install`.
3. `.env.development` defaults to `http://10.0.2.2:8000` for the Android emulator. For a physical phone, create `.env.local` with `EXPO_PUBLIC_API_URL=http://<computer-LAN-IP>:8000`; use the computer's LAN IP, not `localhost`.
4. Start the local backend on port 8000 and allow inbound port 8000 through the computer firewall. Then run `npx expo start -c` and `npx expo run:android`. The development Android build allows cleartext HTTP; production builds do not.

The API base URL must be the backend origin only. API endpoint constants already include `/api/v1`, so do not append that path to `EXPO_PUBLIC_API_URL`.

## Production API

The `preview` and `production` EAS profiles use `https://transfort-server.onrender.com`. Build with `eas build --profile production --platform android`; the production config rejects missing, HTTP, localhost, emulator, and LAN API URLs. Set the same `EXPO_PUBLIC_API_URL` in EAS's production environment if you manage build variables in the Expo dashboard.

The active delivery map uses the OpenFreeMap Liberty style by default. Set `EXPO_PUBLIC_MAP_STYLE_URL` to another OSM-compatible style URL to use a different provider. Driver GPS is requested only for an assigned delivery and stops when the delivery is completed/cancelled or the driver signs out. Background location requires the driver to grant the platform's background-location permission.

Driver registration submits the personal details, profile photo, Aadhaar, PAN, bank details and agreement confirmation to `POST /api/v1/driver/register` as multipart form data. Driver login calls `POST /api/v1/driver/sendDriverLoginOtp` and verification calls `POST /api/v1/driver/verifyDriverOtp`. Restart Expo after changing an env file so its bundled API URL is refreshed. Native React Native requests do not use browser CORS enforcement.

## Architecture

- `app/`: Expo Router route groups, auth flow, driver tabs, and trip detail route.
- `src/core/`: Axios client/errors, environment and query configuration, auth session provider/guard, shared types and constants.
- `src/features/`: feature-owned data, domain, and presentation modules.
- `src/infrastructure/`: platform storage and future location, notifications, and realtime adapters.
- `src/store/`: Redux Toolkit client session state.
- `src/shared/`: reusable UI components, hooks, utilities, and types.
- `src/theme/`: central palette, spacing, typography, and composed theme.
- `assets/`: retained Expo platform icons and app assets, plus app-owned icon/font directories.

## Checks

- `npm run typecheck`
- `npx expo-doctor`
