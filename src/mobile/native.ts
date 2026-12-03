import { registerPlugin } from "@capacitor/core";

export type NativeTimer = { mode: "COUNTDOWN" | "STOPWATCH"; isRunning: boolean; elapsedSeconds: number; remainingSeconds: number; durationSeconds: number; label: string; scheduleId?: string | null; breaksTaken: number; breakUntilElapsed?: number | null };
export type NativeSchedule = { id: string; name: string; startMinute: number; endMinute: number; days: number[]; enabled: boolean; blockedPackages: string[]; breaks: number; breakMinutes: number; resumeAfterBreak: boolean };
export type NativeAppInfo = { packageName: string; label: string };
export type NativeSession = { id: string; name: string; startAt: number; endAt: number; focusedSeconds: number; mode: "COUNTDOWN" | "STOPWATCH"; tag: string; note: string; scheduleId?: string | null; completed: boolean; breaksTaken: number };

export interface BitOSNativePlugin {
  getState(): Promise<{ timer: NativeTimer | null; schedules: NativeSchedule[]; sessions: NativeSession[]; tags: string[]; preferences: Record<string, unknown>; accessibilityEnabled: boolean; canUseExactAlarms: boolean }>;
  startTimer(options: { mode: "COUNTDOWN" | "STOPWATCH"; minutes: number; label: string; scheduleId?: string }): Promise<void>;
  pauseTimer(): Promise<void>; resumeTimer(): Promise<void>; takeBreak(): Promise<{ started: boolean }>;
  endTimer(options: { tag: string; note: string; name: string }): Promise<{ session: NativeSession | null }>;
  updateSession(options: { id: string; name: string; tag: string; note: string }): Promise<void>;
  saveSchedule(options: { schedule: NativeSchedule }): Promise<void>; deleteSchedule(options: { id: string }): Promise<void>;
  addTag(options: { tag: string }): Promise<{ tags: string[] }>;
  savePreferences(options: { preferences: Record<string, unknown> }): Promise<void>;
  listApps(): Promise<{ apps: NativeAppInfo[] }>;
  openAccessibilitySettings(): Promise<void>; requestExactAlarmPermission(): Promise<void>; requestNotificationPermission(): Promise<void>;
  googleSignIn(): Promise<{ idToken: string; email?: string | null; displayName?: string | null; photoUrl?: string | null }>;
  googleSignOut(): Promise<void>;
}
export const BitOSNative = registerPlugin<BitOSNativePlugin>("BitOSNative");
