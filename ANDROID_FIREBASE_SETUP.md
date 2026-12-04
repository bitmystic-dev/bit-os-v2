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

Google sign-in uses Android Credential Manager through the Capacitor `BitOSNative` plugin. The plugin returns the Google ID token to the React UI, which signs into the Firebase JavaScript SDK with `signInWithCredential`. Firestore and Auth therefore share the same Firebase JS state and UID; the native layer does not create a second Firebase Auth session. The Google Services Gradle plugin `4.6.0` supplies the Web OAuth client ID from `google-services.json` to Credential Manager. The package and SHA-1 registered in Firebase must match the APK's signing certificate.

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

The Firebase-generated `google-services.json` is included at `native-android/app/google-services.json` so Gradle and GitHub Actions use the same project configuration. It contains app/client identifiers, not a service-account private key. Replace it with Firebase's refreshed download after adding the stable signing key's SHA-1. Never commit service-account JSON, private keys, OAuth client secrets, the signing keystore, or signing passwords.

## GitHub Actions APK builds

After the repository is pushed, run **Actions → Build BitOS Android APKs → Run workflow**. The workflow validates that the config matches `app.bitos.mobile` and includes Android and Web OAuth clients, then builds and uploads `BitOS.debug.apk` and `BitOS.apk` separately. It requires all four `BITOS_SIGNING_*` Actions secrets above. Both variants use that stable key so its Firebase SHA-1 matches. The release variant is signed; no release key is stored in the repository or printed in build logs.

## Rules product mapping

- `firestore.rules` → Firebase Console → **Firestore Database → Rules**.
- Realtime Database rules: none; this V1 does not connect to Firebase Realtime Database.
- Storage rules: none; this V1 does not connect to Firebase Storage.

Rules are provided locally only. They have not been deployed.
