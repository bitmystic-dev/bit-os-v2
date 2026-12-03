# Android Firebase setup checklist

The Android package ID is `app.bitos.mobile`. The existing Firebase project is `bitos-auth`. The supplied Firebase Android config is now at `native-android/app/google-services.json`. It contains Firebase app identifiers and OAuth client metadata, but no service-account private key.

## Enable Google sign-in

1. In Firebase Console, select the existing `bitos-auth` project.
2. Open **Authentication → Sign-in method** and enable **Google**. Leave other providers disabled for the BitOS Android sign-in flow.
3. Open **Project settings → Your apps → Add app → Android**. Register package ID `app.bitos.mobile`.
4. Create a stable signing key for GitHub builds. Both the debug and release variants are signed with this same key so Google can validate sign-in consistently. In PowerShell, create the key outside the repository:

   ```powershell
   keytool -genkeypair -v -keystore "$env:USERPROFILE\bitos-signing.jks" `
     -storetype JKS -alias bitos -keyalg RSA -keysize 2048 -validity 10000
   ```

5. Get the key's SHA-1 fingerprint:

   ```powershell
   keytool -list -v -alias bitos -keystore "$env:USERPROFILE\bitos-signing.jks" -storetype JKS
   ```

6. In **Project settings → Your apps → Android app (`app.bitos.mobile`)**, add this SHA-1. In **Authentication → Sign-in method**, enable Google. Then download the refreshed `google-services.json` and replace `native-android/app/google-services.json`. Firebase generates the OAuth client values; do not invent or hardcode them.
7. Add these four secrets under the GitHub repository's **Settings → Secrets and variables → Actions**:
   - `BITOS_SIGNING_KEYSTORE_B64`: base64 contents of `bitos-signing.jks`
   - `BITOS_SIGNING_STORE_PASSWORD`: keystore password
   - `BITOS_SIGNING_KEY_ALIAS`: `bitos`
   - `BITOS_SIGNING_KEY_PASSWORD`: key password

   To copy the keystore as base64 to the clipboard in PowerShell:

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$env:USERPROFILE\bitos-signing.jks")) | Set-Clipboard
   ```

   Keep the `.jks` file and passwords private. Never commit the keystore.

Google sign-in follows Firebase's Android Google sign-in and Android setup guidance: [Firebase Google sign-in](https://firebase.google.com/docs/auth/android/google-signin), [Firebase Android setup](https://firebase.google.com/docs/android/setup). This app is native Kotlin and applies the Google Services Gradle plugin `4.6.0` to the module.

## Firestore setup

1. Keep using the existing Firebase project's Firestore database.
2. In **Firestore Database → Rules**, replace the rules text with the local [`firestore.rules`](firestore.rules) file and publish it yourself.
3. Deploy the trusted aggregation function from a trusted machine when ready:

   ```powershell
   cd functions
   npm install
   npm run build
   firebase deploy --only functions --project bitos-auth
   ```

   The function accepts completed records under `users/{uid}/focusSessions/{sessionId}` and is the only writer allowed to update weekly group totals. Client-written sessions are validated and capped server-side before they contribute. Firebase Functions availability depends on the billing configuration of the existing Firebase project; the app itself has no paid tiers.

## Assign the administrator custom claim

The claim can only be assigned by a trusted environment with Firebase Admin SDK credentials. It is never granted by comparing a client email or by writing a Firestore profile field.

1. Find your Google-authenticated user's Firebase **UID** in **Authentication → Users** after your first successful BitOS sign-in.
2. On a trusted admin workstation, authenticate Application Default Credentials for an operator account authorized to manage Firebase Authentication. Set the existing project ID in PowerShell, then run the local script:

   ```powershell
   gcloud auth application-default login
   $env:GCLOUD_PROJECT = "bitos-auth"
   cd functions
   npm install
   node scripts/set-admin.cjs YOUR_FIREBASE_UID
   ```

3. Sign out and back in to BitOS (or force an ID-token refresh) so the app receives the new claim. The Profile area will show the Admin entry only after Firebase verifies the claim. Its page displays only **Coming Soon**.
4. To remove the claim, run `node scripts/set-admin.cjs YOUR_FIREBASE_UID --remove` in the same trusted environment.

Never commit service-account JSON, private keys, OAuth client secrets, or `google-services.json`.

## Optional Firebase config in GitHub Actions

If GitHub Actions should build an APK with Firebase enabled, create a repository Actions secret named `GOOGLE_SERVICES_JSON_B64` using the base64-encoded contents of the downloaded `google-services.json`. Do not put the JSON itself in workflow YAML or print the secret in logs. If the secret is absent, the workflow builds a Firebase-disabled debug APK.

## Rules product mapping

- `firestore.rules` → Firebase Console → **Firestore Database → Rules**.
- Realtime Database rules: none; this V1 does not connect to Firebase Realtime Database.
- Storage rules: none; this V1 does not connect to Firebase Storage.

Rules are provided locally only. They have not been deployed.
