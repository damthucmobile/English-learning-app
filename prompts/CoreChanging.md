## Core app model after Firebase/local-first setup

### 1. Runtime architecture

- App startup is split into two layers:
  - `src/App.tsx` mounts providers and an `AppRuntime` bridge.
  - `AppRuntime` activates `useOfflineSync()` and `useFirebaseSession()` before rendering navigation.
- `SplashScreen` remains the visual gate for security checks and first-route transition, but the real app core bootstrap now lives in reusable hooks/services instead of in screens.

### 2. Authentication model

- Firebase Authentication is the identity source.
- `src/store/slices/authSlice.ts` now logs in through `firebaseAuthService.signIn()` instead of the placeholder REST flow.
- After sign-in, `firebaseUserService.ensureUserProfile()` creates or updates the Firestore user profile document.
- The normalized user profile is cached locally in SQLite and stored in Redux for UI access.
- `useFirebaseSession()` subscribes to Firebase auth state so app state can recover correctly after restart without re-implementing session logic in screens.

### 3. Data model and ownership

- Remote source of truth:
  - Firestore `users/{userId}` for user profile + FCM token.
  - Firestore `users/{userId}/vocabulary/{vocabularyId}` for saved words.
  - Firestore `users/{userId}/reviews/{reviewId}` for spaced-repetition review schedules.
- Local source of truth for runtime reads:
  - SQLite `user_profiles`
  - SQLite `vocabulary_items`
  - SQLite `review_schedules`
- UI repositories should read from local storage first, then let sync services reconcile with Firebase in the background.

### 4. Local-first and offline sync flow

- `VocabularyRepository` is now local-first and persists to SQLite instead of AsyncStorage.
- `VocabularyRepository` also performs smart upsert for saved words by normalized word identity to reduce duplicate vocabulary rows.
- Saved vocabulary displayed in the dashboard may be re-localized at read time so `meanings` follow the current app language even for items stored earlier in another language.
- The `Recently saved` dashboard list should use direct card tap navigation to the vocabulary detail screen instead of a nested `Relearn` button inside each card.
- In the `Review queue`, the `Relearn` action should route into vocabulary detail/practice instead of writing an immediate incorrect review result from the dashboard card.
- Writes mark entities with `syncStatus = pending`.
- `offlineSyncService` is responsible for:
  - detecting connectivity with NetInfo
  - pushing pending local changes to Firestore
  - pulling remote updates from Firestore
  - merging remote and local entities by `updatedAt`
  - preserving unsynced local changes when offline
  - refreshing scheduled review reminders after sync
- Result: users can still read saved vocabulary and due review data offline, then sync automatically when network returns.

### 4.5. Shared UI infrastructure

- Core reusable UI primitives now belong in `src/components/*` and should be preferred over raw screen-local wrappers when the pattern repeats.
- Shared screen scaffolding should use a common `Screen` container and `AppHeader` instead of duplicating safe-area, back-button, and page-heading logic inside each screen.
- `AppHeader` should support reusable slots/presets for common mobile-header patterns: back/menu on the left, centered title block or center logo, avatar/monogram/logo slots, and compact right-side action buttons.
- App-wide transient feedback should flow through a root-mounted toast host/provider so feature screens can trigger toast messages without wiring ad-hoc overlays.
- Shared overlays should use common components such as `AppModal` and `BottomSheet` instead of feature-local raw `Modal` implementations.
- Feature-specific content can still live inside those shared shells; do not duplicate overlay structure or header scaffolding in each screen.

### 5. Notification model

- FCM reception is configured through:
  - Firebase app files already present in native projects
  - Android Google Services Gradle plugin
  - top-level background handler in `index.js`
  - `NotificationService` foreground/quit-state handlers
- Reminder delivery for vocabulary review is local-device scheduled through Notifee trigger notifications.
- Review reminders are regenerated from SQLite review data, so reminder continuity survives offline periods and app restarts.
- `useFirebaseSession()` also syncs the user FCM token to Firestore for future server-side push orchestration.

### 6. Scaling rules for future changes

- Add new Firebase-backed domains with the same layering:
  - `services/firebase/*` for remote operations
  - `services/localdb/*` for local persistence
  - `services/sync/*` for reconciliation
  - feature repository/hook as the UI-facing boundary
- Screens should not call Firestore, SQLite, or NetInfo directly.
- Keep navigation decisions in Redux/auth state and lifecycle/bootstrap work in reusable hooks.
- If a feature must work offline, design its repository as local-first from day one and treat sync as an infrastructure concern, not screen logic.

### 7. Current operational notes

- iOS requires `pod install` after adding Firebase Auth, Firestore, NetInfo, and Quick SQLite.
- Android requires `com.google.gms.google-services` in Gradle, now added.
- Receiving actual server-driven reminder pushes still requires backend or Cloud Functions to send FCM messages; the app is now ready to receive them and already supports local reminder scheduling from the review plan.
