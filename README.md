# BaseRN — Production-Ready React Native Starter

> React Native 0.85 · TypeScript · Redux Toolkit · Zustand · React Navigation 7 · Socket.io · Firebase · Axios

---

## Table of Contents
- [Architecture](#architecture)
- [Folder Structure](#folder-structure)
- [Getting Started](#getting-started)
- [Environment Setup](#environment-setup)
- [Path Aliases](#path-aliases)
- [Navigation](#navigation)
- [State Management](#state-management)
- [API Layer](#api-layer)
- [Socket](#socket)
- [Push Notifications](#push-notifications)
- [Security](#security)
- [Theming & Dark Mode](#theming--dark-mode)
- [Code Quality](#code-quality)
- [Scripts](#scripts)

---

## Architecture

Clean Architecture layered approach:

```
Presentation  →  screens, components
Application   →  hooks, store, zustand
Domain        →  types, constants, slices
Infrastructure→  services (API, socket, notifications, storage)
```

Redux handles **business/domain state** (auth, server data).
Zustand handles **UI state** (theme preference, loading indicators).

---

## Folder Structure

```
src/
├── assets/           # Images, fonts, icons
├── components/       # Reusable design-system components
│   ├── Button/
│   ├── Text/
│   ├── Input/
│   └── Loader/
├── constants/        # Route names, app config, token keys
├── features/         # Feature modules (screens + hooks scoped to feature)
│   ├── auth/screens/
│   ├── chat/hooks/
│   ├── home/screens/
│   ├── profile/screens/
│   └── splash/screens/
├── hooks/            # App-wide custom hooks
├── navigation/       # Navigator definitions + TypeScript types
├── services/
│   ├── api/          # Axios client + interceptors + endpoints
│   ├── notification/ # Firebase + Notifee
│   ├── security/     # Jailbreak / root detection
│   ├── socket/       # Socket.io manager
│   └── storage/      # Keychain wrapper
├── store/            # Redux Toolkit + redux-persist
│   └── slices/
├── themes/           # Design tokens (colors, typography, spacing, shadows)
├── utils/            # Logger, debounce, storage helpers, date utils, scale
└── zustand/          # Zustand stores (theme, loading)
```

---

## Getting Started

```bash
yarn install --ignore-engines
yarn pod-install          # iOS only
yarn start
yarn ios                  # or yarn android
```

---

## Environment Setup

```bash
cp .env.example .env.development
cp .env.example .env.staging
cp .env.example .env.production
```

| Variable      | Description                               |
|---------------|-------------------------------------------|
| API_URL       | REST API base URL                         |
| SOCKET_URL    | WebSocket server URL                      |
| ENVIRONMENT   | development / staging / production        |
| ENABLE_LOGS   | true / false                              |

Build for a specific environment:
```bash
yarn android:staging      # ENVFILE=.env.staging
yarn ios:prod             # ENVFILE=.env.production
```

> iOS requires a minor native setup for react-native-config.
> See: https://github.com/luggit/react-native-config#ios

---

## Path Aliases

```ts
import { Button }       from '@components/Button';
import { useTheme }     from '@hooks/useTheme';
import { apiClient }    from '@services/api';
import { store }        from '@store';
import { APP_ROUTES }   from '@constants/routes';
```

Configured in tsconfig.json (TypeScript) and babel.config.js (Metro).

---

## Navigation

```
RootNavigator
├── SplashScreen       (bootstrap: security + notifications + auth check)
├── AuthNavigator  →   LoginScreen
└── AppNavigator   →   TabNavigator  →  HomeScreen / ProfileScreen
```

Typed params in src/navigation/types.ts — every navigate() call is fully type-safe.

---

## State Management

### Redux (business state)
```ts
const dispatch = useAppDispatch();
dispatch(loginAsync({ email, password }));
const user = useAppSelector(state => state.auth.user);
```
Auth state persisted to AsyncStorage via redux-persist.

### Zustand (UI state)
```ts
// Theme
const { colorScheme, setColorScheme } = useThemeStore();
setColorScheme('dark');

// Granular loading keys
const { startLoading, stopLoading } = useLoadingStore();
startLoading('submitForm');
```

---

## API Layer

```ts
import { apiClient, ENDPOINTS } from '@services/api';
const { data } = await apiClient.post(ENDPOINTS.AUTH.LOGIN, credentials);
```

- Auto Authorization header
- Transparent token refresh on 401
- Request/response logging in dev
- 30 s timeout

---

## Socket

```ts
import { socketManager } from '@services/socket';
await socketManager.connect();
socketManager.emit('message:send', payload);
socketManager.on('message:new', handler);
```

See src/features/chat/hooks/useChatSocket.ts for the full React hook example.

---

## Push Notifications

### Android setup
1. Place google-services.json in android/app/
2. Add `classpath 'com.google.gms:google-services:4.4.0'` to android/build.gradle
3. Add `apply plugin: 'com.google.gms.google-services'` to android/app/build.gradle

### iOS setup
1. Place GoogleService-Info.plist in ios/baseRN/
2. Enable Push Notifications + Background Modes in Xcode capabilities

---

## Security

- Tokens stored in OS **Keychain/Keystore** via react-native-keychain (never plaintext)
- Jailbreak/root detection via react-native-device-info
- All security checks run at startup in SplashScreen

For iOS jailbreak detection add `jail-monkey`:
```bash
yarn add jail-monkey && cd ios && pod install
```

---

## Theming & Dark Mode

```ts
const { colors, spacing, isDark } = useTheme();
// All tokens:
colors.primary / colors.background / colors.textPrimary
spacing[4]           // 16px
borderRadius.lg      // 12px
shadows.md           // platform shadow
```

User preference persisted across restarts; respects system setting by default.

---

## Code Quality

```bash
yarn lint / yarn lint:fix
yarn format
yarn type-check
yarn test / yarn test:coverage
```

Husky pre-commit hook runs lint-staged on every commit.

---

## Scripts

| Script               | Description                         |
|----------------------|-------------------------------------|
| yarn start           | Metro bundler                       |
| yarn start:reset     | Metro with cleared cache            |
| yarn android         | Android dev build                   |
| yarn android:staging | Android staging build               |
| yarn android:prod    | Android production build            |
| yarn ios             | iOS simulator                       |
| yarn pod-install     | Install CocoaPods                   |
| yarn lint / lint:fix | ESLint                              |
| yarn format          | Prettier                            |
| yarn type-check      | TypeScript check                    |
| yarn test            | Jest                                |
| yarn test:coverage   | Jest + coverage                     |
| yarn clean           | Clean build artefacts               |
| yarn android:clean   | Clean Gradle cache                  |
