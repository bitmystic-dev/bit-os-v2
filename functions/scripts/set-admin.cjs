#!/usr/bin/env node
const { applicationDefault, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

async function main() {
  const [uid, action] = process.argv.slice(2);
  const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
  if (!uid || uid.startsWith("--") || (action && action !== "--remove")) {
    throw new Error("Usage: node scripts/set-admin.cjs <firebase-auth-uid> [--remove]");
  }
  if (!projectId) throw new Error("Set GCLOUD_PROJECT (the existing Firebase project ID) before running this trusted admin task.");
  initializeApp({ credential: applicationDefault(), projectId });
  const auth = getAuth();
  const user = await auth.getUser(uid);
  const claims = { ...(user.customClaims || {}) };
  if (action === "--remove") delete claims.admin;
  else claims.admin = true;
  await auth.setCustomUserClaims(uid, claims);
  console.log(`Updated admin claim for Firebase UID ${uid}: ${action === "--remove" ? "removed" : "enabled"}.`);
  console.log("The user must sign out and back in, or refresh their ID token, before the app reflects the change.");
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
