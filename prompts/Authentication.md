## Authentication Design

### Current architecture

- Firebase Auth remains the source of truth for session state.
- App session hydration continues to flow through `useFirebaseSession` and `firebaseUserService.ensureUserProfile`.
- Redux auth state remains the UI-facing contract for login, logout, and error display.

### Supported sign-in methods

- Email/password via `firebaseAuthService.signIn(email, password)`.
- Google Sign-In via `firebaseAuthService.signInWithGoogle()`.

### Google Sign-In flow

1. Configure Google Sign-In lazily inside `FirebaseAuthService`.
2. On Android, require `GOOGLE_WEB_CLIENT_ID` from env before launching Google Sign-In.
3. Run Google Sign-In native flow.
4. Exchange Google `idToken` for Firebase credential with `auth.GoogleAuthProvider.credential(...)`.
5. Sign into Firebase with `signInWithCredential`.
6. Reuse the existing profile hydration pipeline:
   - `firebaseUserService.ensureUserProfile(user)`
   - `localDatabaseService.upsertUserProfile(profile, profile.syncStatus ?? 'synced')`
   - auth state hydration in `useFirebaseSession`
   - if Firestore denies access to `users/{uid}`, keep the Firebase Auth session alive, build a local fallback profile, and mark sync as `failed` instead of rejecting login

### iOS requirements

- `GoogleService-Info.plist` must be present in the Xcode target resources.
- `Info.plist` must include `CFBundleURLSchemes` using `REVERSED_CLIENT_ID`.
- `AppDelegate.swift` must forward callback URLs to `GIDSignIn.sharedInstance.handle(url)`.
- For this repo on iOS 12+, do not forward Google Sign-In callback URLs back through `GIDSignIn.sharedInstance.handle(url)` from `AppDelegate`; `ASWebAuthenticationSession` already resumes the AppAuth flow internally and double forwarding can crash with `OIDExternalUserAgentSession after it already completed`.

### Android requirements

- `android/app/google-services.json` must contain Google OAuth clients.
- `GOOGLE_WEB_CLIENT_ID` must be set in the active env file.
- The current repository snapshot now includes an Android Web OAuth client in `android/app/google-services.json`.
- Android Google Sign-In still requires the active `.env` file to provide the same Web client ID through `GOOGLE_WEB_CLIENT_ID`.
- `.env.example` has been updated with the current Android Web client ID and should be mirrored into the active env file used at build time.

### Environment variables

- `GOOGLE_IOS_CLIENT_ID`: can be sourced from `ios/GoogleService-Info.plist` `CLIENT_ID` and is currently available in this repo.
- `GOOGLE_WEB_CLIENT_ID`: required on Android, recommended for parity across environments.

### Repo-derived values currently available

- `ios/GoogleService-Info.plist` `CLIENT_ID` = `150723761098-jv49a0dg1t2ic2gsi1hm0co637cit6mg.apps.googleusercontent.com`
- `ios/GoogleService-Info.plist` `REVERSED_CLIENT_ID` = `com.googleusercontent.apps.150723761098-jv49a0dg1t2ic2gsi1hm0co637cit6mg`
- Firebase project id from native config = `learning-english-db6e6`
- `android/app/google-services.json` Web client ID = `150723761098-b80ca0hi5opij49kk3udcrnbp514mipm.apps.googleusercontent.com`

### Firestore rules

- Repo now includes `firestore.rules`, `firebase.json`, and `.firebaserc` for project `learning-english-db6e6`.
- Current rules allow authenticated users to read, create, and update only their own `users/{uid}`, `users/{uid}/vocabulary/{itemId}`, and `users/{uid}/reviews/{reviewId}` documents where `request.auth.uid == userId`.
- Deletes remain blocked for those paths until a stronger data-retention requirement is defined.
- Deploy command: `npx --yes firebase-tools deploy --only firestore:rules --project learning-english-db6e6`
- Current blocker on this machine: deploy requires a valid Firebase CLI login session; `npx firebase-tools` is available, but `firebase login` has not been completed yet.
- If the Firebase Console still shows a global deny-all rule, those repo rules have not been deployed yet; that deny-all rule will continue to cause `firestore/permission-denied` for profile hydration and offline sync.

### Stability rules

- Keep Firebase Auth as the only persisted session authority.
- Treat Google Sign-In as an identity provider feeding Firebase, not as a separate session system.
- Always sign out from Firebase first, then best-effort clear local Google session.
- Prefer clear configuration errors over generic `internal-error` failures.
- Do not make successful Firebase Auth sign-in depend on Firestore profile write permission; degrade profile sync locally when backend rules block `users/{uid}`.
- Firestore permission errors for user profile, vocabulary, review, and token sync should be handled as degraded sync when possible, not as fatal session crashes.
- Do not hardcode client IDs in TS when they can live in Firebase config or env.

### Validation checklist

- `npx tsc --noEmit`
- `pod install`
- `xcodebuild -workspace ios/baseRN.xcworkspace -scheme baseRN -configuration Debug -sdk iphonesimulator CODE_SIGNING_ALLOWED=NO build`
- Verify email/password sign-in still works.
- Verify Google Sign-In on iOS.
- Verify app still enters authenticated state when Firestore returns `permission-denied` for `users/{uid}`.
- Verify Google Sign-In on Android only after replacing `google-services.json` with one that includes OAuth clients.
