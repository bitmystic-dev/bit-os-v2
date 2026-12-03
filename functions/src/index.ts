import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { onDocumentCreated } from "firebase-functions/v2/firestore";

initializeApp();
const db = getFirestore();
const MAX_SESSION_SECONDS = 12 * 60 * 60;
const MAX_DAILY_FOCUS_SECONDS = 8 * 60 * 60;
const MAX_DAILY_SESSION_COUNT = 20;

function weekStartUtc(milliseconds: number) {
  const date = new Date(milliseconds);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - daysSinceMonday);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

/** The client may submit a session, but only this trusted trigger writes group totals. */
export const aggregateCompletedFocusSession = onDocumentCreated(
  "users/{userId}/focusSessions/{sessionId}",
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;
    const data = snapshot.data();
    const { userId, sessionId } = event.params;
    const startAt = Number(data.startAt);
    const endAt = Number(data.endAt);
    const focusedSeconds = Number(data.focusedSeconds);
    const now = Date.now();
    if (
      data.completed !== true ||
      !Number.isFinite(startAt) ||
      !Number.isFinite(endAt) ||
      !Number.isFinite(focusedSeconds) ||
      endAt <= startAt ||
      endAt > now + 60_000 ||
      now - startAt > MAX_SESSION_SECONDS ||
      focusedSeconds < 1 ||
      focusedSeconds > MAX_SESSION_SECONDS ||
      focusedSeconds > Math.floor((endAt - startAt) / 1000)
    )
      return;

    // A whole session belongs to the UTC week and day in which it ends.
    // This avoids inventing focus-time distribution across pauses or breaks.
    const completionAt = Math.max(startAt, endAt - 1);
    const endWeek = weekStartUtc(completionAt);
    const dayId = new Date(completionAt).toISOString().slice(0, 10);
    const dailyGuard = db.doc(`users/${userId}/focusGuards/${dayId}`);
    const marker = db.doc(`aggregationEvents/${event.id}`);
    const memberships = db.collection(`users/${userId}/groupMemberships`);
    await db.runTransaction(async (transaction) => {
      const alreadyProcessed = await transaction.get(marker);
      if (alreadyProcessed.exists) return;
      const [guardSnapshot, membershipSnapshot] = await Promise.all([
        transaction.get(dailyGuard),
        transaction.get(memberships),
      ]);
      const priorSeconds = Number(guardSnapshot.data()?.focusedSeconds ?? 0);
      const priorCount = Number(guardSnapshot.data()?.sessionCount ?? 0);
      if (
        priorSeconds + focusedSeconds > MAX_DAILY_FOCUS_SECONDS ||
        priorCount >= MAX_DAILY_SESSION_COUNT
      ) {
        transaction.create(marker, {
          ignored: true,
          reason: "daily-limit",
          createdAt: FieldValue.serverTimestamp(),
        });
        return;
      }

      const groups = membershipSnapshot.docs.slice(0, 100);
      const weekId = endWeek.toISOString().slice(0, 10);
      for (const membership of groups) {
        const stats = db.doc(`groups/${membership.id}/weeklyStats/${weekId}/members/${userId}`);
        transaction.set(
          stats,
          {
            uid: userId,
            focusedSeconds: FieldValue.increment(focusedSeconds),
            completedSessions: FieldValue.increment(1),
            completedSessionSeconds: FieldValue.increment(focusedSeconds),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        );
      }
      transaction.set(
        dailyGuard,
        {
          focusedSeconds: priorSeconds + focusedSeconds,
          sessionCount: priorCount + 1,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      transaction.create(marker, { userId, sessionId, createdAt: FieldValue.serverTimestamp() });
    });
  },
);
