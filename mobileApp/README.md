# TransportHub Driver Mobile App

Expo React Native driver app using Expo Router and a feature-based source layout.

## Run locally

1. Install Node.js 22.13 or newer and npm.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the confirmed TransportHub API base URL when available.
4. Start Expo with `npx expo start` and open the project on an Android or iOS device/simulator.

The onboarding is a static local preview: enter any non-empty login values, use demo OTP `11111`, select documents locally, and complete the personal details form to open the dashboard. The demo profile is kept in app memory and is not sent to a server. Login, trips, notifications, and profile are not connected to a backend. No endpoint paths or sample server data are included. `src/core/api/endpoints.ts` is intentionally empty pending review of the existing Server APIs.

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