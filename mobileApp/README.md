# TransportHub Driver Mobile App

Expo React Native driver app using Expo Router and a feature-based source layout.

## Run locally

1. Install Node.js 22.13 or newer and npm.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the backend origin, such as `http://192.168.1.20:8000` (use your computer's LAN IP on a physical phone; do not add `/api/v1`).
4. Build and start a development client with `npx expo run:android` (or `npx expo run:ios` on macOS). MapLibre and background GPS require a native development build; Expo Go does not include these native modules.

The active delivery map uses the OpenFreeMap Liberty style by default. Set `EXPO_PUBLIC_MAP_STYLE_URL` to another OSM-compatible style URL to use a different provider. Driver GPS is requested only for an assigned delivery and stops when the delivery is completed/cancelled or the driver signs out. Background location requires the driver to grant the platform's background-location permission.

Driver registration submits the personal details, profile photo, Aadhaar, PAN, bank details and agreement confirmation to `POST /api/v1/driver/register` as multipart form data. Keep the backend running and restart Expo after changing `.env` so the API URL is reloaded. Login, trips, notifications and profile remain local preview flows unless otherwise connected.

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
