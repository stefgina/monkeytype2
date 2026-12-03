import type { FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  GithubAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  type Firestore,
} from "firebase/firestore/lite";
import { createSignal } from "solid-js";

import type { KeyboardSetup, Mt2AccountData, Mt2SessionRecord } from "./types";

import { getNamedFirebaseApp } from "../integrations/firebase-app";
import { showNoticeNotification } from "../states/notifications";
import {
  isMt2CloudConfigured,
  MT2_FIREBASE_CONFIG,
} from "./firebase-sync-config";
import { trackMt2Event } from "./site-analytics";
import {
  applyCloudMergedData,
  getMt2Snapshot,
  mergeMt2AccountData,
  subscribeMt2Persist,
} from "./store";

export type Mt2SyncStatus =
  | "unconfigured"
  | "signed_out"
  | "syncing"
  | "synced"
  | "error";

export type Mt2SyncUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
};

const APP_NAME = "monkeytype2-sync";

const [syncUser, setSyncUser] = createSignal<Mt2SyncUser | null>(null);
const [syncStatus, setSyncStatus] = createSignal<Mt2SyncStatus>(
  isMt2CloudConfigured() ? "signed_out" : "unconfigured",
);
const [syncError, setSyncError] = createSignal<string | null>(null);
const [lastSyncedAt, setLastSyncedAt] = createSignal<number | null>(null);

export { syncUser, syncStatus, syncError, lastSyncedAt };

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firestoreDb: Firestore | null = null;
let initialized = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let lastFocusPullAt = 0;

function ensureFirebase(): { auth: Auth; db: Firestore } | null {
  if (!isMt2CloudConfigured()) return null;
  if (firebaseAuth !== null && firestoreDb !== null) {
    return { auth: firebaseAuth, db: firestoreDb };
  }
  firebaseApp = getNamedFirebaseApp(APP_NAME, MT2_FIREBASE_CONFIG);
  firebaseAuth = getAuth(firebaseApp);
  firestoreDb = getFirestore(firebaseApp);
  return { auth: firebaseAuth, db: firestoreDb };
}

function monthKey(timestamp: number): string {
  const d = new Date(timestamp);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function stripUndefined(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item));
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out;
  }
  return value;
}

type RemoteProfileDoc = {
  version?: 1;
  activeKeyboardId?: string;
  activeLayout?: Mt2AccountData["activeLayout"];
  keyboards?: KeyboardSetup[];
  deletedKeyboardIds?: string[];
  deletedSessionIds?: string[];
  updatedAt?: number;
};

type RemoteMonthDoc = {
  sessions?: Mt2SessionRecord[];
  updatedAt?: number;
};

async function pullAndMergeAndPush(
  uid: string,
  pushAllMonths: boolean,
): Promise<void> {
  const ctx = ensureFirebase();
  if (ctx === null) return;

  setSyncStatus("syncing");
  setSyncError(null);

  try {
    const profileRef = doc(ctx.db, "users", uid);
    const monthsCol = collection(ctx.db, "users", uid, "months");

    const [profileSnap, monthsSnap] = await Promise.all([
      getDoc(profileRef),
      getDocs(monthsCol),
    ]);

    const remoteProfile: RemoteProfileDoc = profileSnap.exists()
      ? profileSnap.data()
      : {};

    const remoteSessions: Mt2SessionRecord[] = [];
    const remoteMonthCounts = new Map<string, number>();

    monthsSnap.forEach((docSnap) => {
      const data = docSnap.data() as RemoteMonthDoc;
      const list = Array.isArray(data.sessions) ? data.sessions : [];
      remoteMonthCounts.set(docSnap.id, list.length);
      for (const s of list) {
        remoteSessions.push(s);
      }
    });

    const localSnapshot = getMt2Snapshot();
    const merged = mergeMt2AccountData(localSnapshot, {
      activeKeyboardId: remoteProfile.activeKeyboardId,
      activeLayout: remoteProfile.activeLayout,
      keyboards: remoteProfile.keyboards,
      sessions: remoteSessions,
      deletedKeyboardIds: remoteProfile.deletedKeyboardIds,
      deletedSessionIds: remoteProfile.deletedSessionIds,
    });

    applyCloudMergedData(merged);

    // Group merged sessions by YYYY-MM
    const byMonth = new Map<string, Mt2SessionRecord[]>();
    for (const s of merged.sessions) {
      const mk = monthKey(s.timestamp);
      const bucket = byMonth.get(mk);
      if (bucket !== undefined) {
        bucket.push(s);
      } else {
        byMonth.set(mk, [s]);
      }
    }

    const now = Date.now();
    const currentMonth = monthKey(now);

    const writes: Promise<void>[] = [
      setDoc(
        profileRef,
        stripUndefined({
          version: 1,
          activeKeyboardId: merged.activeKeyboardId,
          activeLayout: merged.activeLayout,
          keyboards: merged.keyboards,
          deletedKeyboardIds: merged.deletedKeyboardIds ?? [],
          deletedSessionIds: merged.deletedSessionIds ?? [],
          updatedAt: now,
        }) as Record<string, unknown>,
      ),
    ];

    // Write months that changed or are new (or current month on quick push)
    const allMonthKeys = new Set([
      ...byMonth.keys(),
      ...remoteMonthCounts.keys(),
    ]);
    for (const mk of allMonthKeys) {
      const nextList = byMonth.get(mk) ?? [];
      const prevCount = remoteMonthCounts.get(mk);
      const shouldWrite =
        pushAllMonths || mk === currentMonth || prevCount !== nextList.length;
      if (shouldWrite) {
        writes.push(
          setDoc(
            doc(ctx.db, "users", uid, "months", mk),
            stripUndefined({
              sessions: nextList,
              updatedAt: now,
            }) as Record<string, unknown>,
          ),
        );
      }
    }

    await Promise.all(writes);
    setLastSyncedAt(now);
    setSyncStatus("synced");
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Cloud sync failed";
    console.warn("monkeytype2 cloud sync error:", e);
    setSyncError(msg);
    setSyncStatus("error");
  }
}

function schedulePush(): void {
  const user = syncUser();
  if (user === null) return;
  if (pushTimer !== null) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    const current = syncUser();
    if (current !== null) {
      void pullAndMergeAndPush(current.uid, false);
    }
  }, 700);
}

function toSyncUser(user: User): Mt2SyncUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
  };
}

export function initMt2CloudSync(): void {
  if (initialized) return;
  initialized = true;

  if (!isMt2CloudConfigured()) {
    setSyncStatus("unconfigured");
    return;
  }

  const ctx = ensureFirebase();
  if (ctx === null) return;

  subscribeMt2Persist(() => {
    schedulePush();
  });

  onAuthStateChanged(ctx.auth, (user) => {
    if (user !== null) {
      setSyncUser(toSyncUser(user));
      void pullAndMergeAndPush(user.uid, true);
    } else {
      setSyncUser(null);
      setSyncStatus("signed_out");
    }
  });

  window.addEventListener("focus", () => {
    const user = syncUser();
    const now = Date.now();
    if (user !== null && now - lastFocusPullAt > 30_000) {
      lastFocusPullAt = now;
      void pullAndMergeAndPush(user.uid, false);
    }
  });
}

export async function signInMt2WithGoogle(): Promise<boolean> {
  const ctx = ensureFirebase();
  if (ctx === null) return false;
  try {
    setSyncError(null);
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(ctx.auth, provider);
    trackMt2Event("sync_sign_in", { provider: "google" });
    showNoticeNotification(
      `synced as ${cred.user.email ?? cred.user.displayName ?? "account"}`,
      { durationMs: 2000 },
    );
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Sign-in cancelled";
    setSyncError(msg);
    return false;
  }
}

export async function signInMt2WithGithub(): Promise<boolean> {
  const ctx = ensureFirebase();
  if (ctx === null) return false;
  try {
    setSyncError(null);
    const provider = new GithubAuthProvider();
    const cred = await signInWithPopup(ctx.auth, provider);
    trackMt2Event("sync_sign_in", { provider: "github" });
    showNoticeNotification(
      `synced as ${cred.user.email ?? cred.user.displayName ?? "GitHub"}`,
      { durationMs: 2000 },
    );
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Sign-in cancelled";
    setSyncError(msg);
    return false;
  }
}

export async function signInMt2WithEmail(
  email: string,
  password: string,
): Promise<boolean> {
  const ctx = ensureFirebase();
  if (ctx === null) return false;
  try {
    setSyncError(null);
    const cred = await signInWithEmailAndPassword(
      ctx.auth,
      email.trim(),
      password,
    );
    trackMt2Event("sync_sign_in", { provider: "email" });
    showNoticeNotification(`signed in as ${cred.user.email ?? "account"}`, {
      durationMs: 2000,
    });
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Sign-in failed";
    setSyncError(msg);
    return false;
  }
}

export async function signUpMt2WithEmail(
  email: string,
  password: string,
): Promise<boolean> {
  const ctx = ensureFirebase();
  if (ctx === null) return false;
  try {
    setSyncError(null);
    const cred = await createUserWithEmailAndPassword(
      ctx.auth,
      email.trim(),
      password,
    );
    trackMt2Event("sync_sign_in", { provider: "email_signup" });
    showNoticeNotification(
      `account created · ${cred.user.email ?? "signed in"}`,
      { durationMs: 2000 },
    );
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Sign-up failed";
    setSyncError(msg);
    return false;
  }
}

export async function resetMt2Password(email: string): Promise<boolean> {
  const ctx = ensureFirebase();
  if (ctx === null) return false;
  const trimmed = email.trim();
  if (trimmed.length === 0) {
    setSyncError("enter your email address first");
    return false;
  }
  try {
    setSyncError(null);
    await sendPasswordResetEmail(ctx.auth, trimmed);
    showNoticeNotification(`password reset sent to ${trimmed}`, {
      durationMs: 2600,
    });
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not send reset email";
    setSyncError(msg);
    return false;
  }
}

export async function signOutMt2Cloud(): Promise<void> {
  const ctx = ensureFirebase();
  if (ctx === null) return;
  await signOut(ctx.auth);
  showNoticeNotification("signed out · local stats kept in browser", {
    durationMs: 2000,
  });
}

export async function syncMt2Now(): Promise<void> {
  const user = syncUser();
  if (user === null) return;
  await pullAndMergeAndPush(user.uid, true);
  if (syncStatus() === "synced") {
    showNoticeNotification("synced across machines", {
      durationMs: 1400,
    });
  }
}
