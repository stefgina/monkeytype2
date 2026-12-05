import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
  type Firestore,
} from "firebase/firestore/lite";

import type {
  KeyboardFormFactor,
  Mt2LayoutId,
  Mt2SessionRecord,
} from "./types";

import { getNamedFirebaseApp } from "../integrations/firebase-app";
import { syncUser } from "./cloud-sync";
import {
  isMt2CloudConfigured,
  MT2_FIREBASE_CONFIG,
} from "./firebase-sync-config";
import { mt2Account } from "./store";

const APP_NAME = "monkeytype2-sync";

export type LeaderboardModeKey =
  | "time_15"
  | "time_30"
  | "time_60"
  | "time_120"
  | "words_10"
  | "words_25"
  | "words_50"
  | "words_100";

export const LEADERBOARD_MODES: readonly {
  key: LeaderboardModeKey;
  mode: "time" | "words";
  mode2: string;
  label: string;
}[] = [
  { key: "time_15", mode: "time", mode2: "15", label: "time 15" },
  { key: "time_30", mode: "time", mode2: "30", label: "time 30" },
  { key: "time_60", mode: "time", mode2: "60", label: "time 60" },
  { key: "time_120", mode: "time", mode2: "120", label: "time 120" },
  { key: "words_10", mode: "words", mode2: "10", label: "words 10" },
  { key: "words_25", mode: "words", mode2: "25", label: "words 25" },
  { key: "words_50", mode: "words", mode2: "50", label: "words 50" },
  { key: "words_100", mode: "words", mode2: "100", label: "words 100" },
];

export type Mt2LeaderboardEntry = {
  uid: string;
  displayName: string;
  wpm: number;
  rawWpm: number;
  acc: number;
  consistency: number;
  timestamp: number;
  keyboardBrand: string;
  keyboardName: string;
  formFactor: KeyboardFormFactor;
  switchName: string;
  switchColor: string;
  layout: Mt2LayoutId;
};

function getDb(): Firestore | null {
  if (!isMt2CloudConfigured()) return null;
  const app = getNamedFirebaseApp(APP_NAME, MT2_FIREBASE_CONFIG);
  return getFirestore(app);
}

function getBucketId(
  modeKey: LeaderboardModeKey,
  category: KeyboardFormFactor | "all",
): string {
  return category === "all" ? modeKey : `${modeKey}__${category}`;
}

function getDisplayName(): string {
  const custom = mt2Account.username.trim();
  if (custom.length > 0 && custom !== "stefgina" && custom !== "guest") {
    return custom.slice(0, 24);
  }
  const u = syncUser();
  if (u?.displayName !== undefined && u.displayName !== null) {
    const trimmed = u.displayName.trim();
    if (trimmed.length > 0) return trimmed.slice(0, 24);
  }
  if (u?.email !== undefined && u.email !== null) {
    const prefix = u.email.split("@")[0]?.trim() ?? "";
    if (prefix.length > 0) return prefix.slice(0, 24);
  }
  return custom.length > 0 ? custom.slice(0, 24) : "anonymous";
}

function buildEntryFromSession(
  uid: string,
  displayName: string,
  session: Mt2SessionRecord,
): Mt2LeaderboardEntry {
  const kb = mt2Account.keyboards.find((k) => k.id === session.keyboardId);
  return {
    uid,
    displayName,
    wpm: Math.round(session.wpm * 100) / 100,
    rawWpm: Math.round(session.rawWpm * 100) / 100,
    acc: Math.round(session.acc * 100) / 100,
    consistency: Math.round(session.consistency * 100) / 100,
    timestamp: session.timestamp,
    keyboardBrand: kb?.brand ?? "",
    keyboardName: kb?.name ?? session.keyboardName,
    formFactor: kb?.formFactor ?? "staggered",
    switchName: kb?.switchName ?? "—",
    switchColor: kb?.switchColor ?? "#646669",
    layout: session.layout,
  };
}

async function upsertBucketEntry(
  bucketId: string,
  entry: Mt2LeaderboardEntry,
  forceUpdateName: boolean,
): Promise<void> {
  const db = getDb();
  if (db === null) return;
  const ref = doc(db, "leaderboards", bucketId, "entries", entry.uid);
  const existingSnap = await getDoc(ref);
  if (existingSnap.exists()) {
    const prev = existingSnap.data() as Partial<Mt2LeaderboardEntry>;
    const prevWpm = typeof prev.wpm === "number" ? prev.wpm : 0;
    if (entry.wpm < prevWpm) {
      if (forceUpdateName && prev.displayName !== entry.displayName) {
        await setDoc(ref, {
          ...prev,
          displayName: entry.displayName,
          uid: entry.uid,
        });
      }
      return;
    }
  }
  await setDoc(ref, entry);
}

export async function submitSessionToLeaderboard(
  session: Mt2SessionRecord,
): Promise<void> {
  const user = syncUser();
  // Must be signed in to score on the leaderboard
  if (user === null) return;
  if (
    session.wpm <= 0 ||
    session.wpm > 350 ||
    session.acc < 50 ||
    session.acc > 100
  ) {
    return;
  }

  const matched = LEADERBOARD_MODES.find(
    (m) => m.mode === session.mode && m.mode2 === session.mode2,
  );
  if (matched === undefined) return;

  const entry = buildEntryFromSession(user.uid, getDisplayName(), session);
  try {
    await Promise.all([
      upsertBucketEntry(getBucketId(matched.key, "all"), entry, false),
      upsertBucketEntry(
        getBucketId(matched.key, entry.formFactor),
        entry,
        false,
      ),
    ]);
  } catch (e) {
    console.warn("Leaderboard submission failed:", e);
  }
}

const ALL_FORM_FACTORS: readonly KeyboardFormFactor[] = [
  "staggered",
  "split_columnar",
  "split_staggered",
  "ortholinear",
  "alice",
];

function computeBestByBucket(
  uid: string,
  displayName: string,
): Map<string, Mt2LeaderboardEntry> {
  const bestByBucket = new Map<string, Mt2LeaderboardEntry>();

  for (const session of mt2Account.sessions) {
    if (
      session.wpm <= 0 ||
      session.wpm > 350 ||
      session.acc < 50 ||
      session.acc > 100
    ) {
      continue;
    }
    const matched = LEADERBOARD_MODES.find(
      (m) => m.mode === session.mode && m.mode2 === session.mode2,
    );
    if (matched === undefined) continue;

    const entry = buildEntryFromSession(uid, displayName, session);
    const overallBucket = getBucketId(matched.key, "all");
    const catBucket = getBucketId(matched.key, entry.formFactor);

    for (const b of [overallBucket, catBucket]) {
      const cur = bestByBucket.get(b);
      if (cur === undefined || entry.wpm > cur.wpm) {
        bestByBucket.set(b, entry);
      }
    }
  }

  return bestByBucket;
}

export async function syncAllPersonalBestsToLeaderboard(
  forceUpdateName = false,
): Promise<void> {
  const user = syncUser();
  if (user === null) return;

  const bestByBucket = computeBestByBucket(user.uid, getDisplayName());

  try {
    await Promise.all(
      [...bestByBucket.entries()].map(async ([bucketId, entry]) =>
        upsertBucketEntry(bucketId, entry, forceUpdateName),
      ),
    );
  } catch (e) {
    console.warn("Leaderboard full PB sync failed:", e);
  }
}

/**
 * Full authoritative reconciliation of the signed-in user's leaderboard entries:
 * overwrites every bucket with the true current PB (including lower WPM or
 * reassigned keyboard/form-factor) and deletes entries from buckets where the
 * user no longer has any qualifying run.
 */
export async function reconcileAllLeaderboardEntries(): Promise<void> {
  const user = syncUser();
  if (user === null) return;
  const db = getDb();
  if (db === null) return;

  const bestByBucket = computeBestByBucket(user.uid, getDisplayName());
  const allBucketIds: string[] = [];
  for (const m of LEADERBOARD_MODES) {
    allBucketIds.push(getBucketId(m.key, "all"));
    for (const ff of ALL_FORM_FACTORS) {
      allBucketIds.push(getBucketId(m.key, ff));
    }
  }

  try {
    await Promise.all(
      allBucketIds.map(async (bucketId) => {
        const ref = doc(db, "leaderboards", bucketId, "entries", user.uid);
        const target = bestByBucket.get(bucketId);
        if (target !== undefined) {
          await setDoc(ref, target);
        } else {
          await deleteDoc(ref);
        }
      }),
    );
  } catch (e) {
    console.warn("Leaderboard reconciliation failed:", e);
  }
}

export async function fetchMt2Leaderboard(
  modeKey: LeaderboardModeKey,
  category: KeyboardFormFactor | "all",
): Promise<Mt2LeaderboardEntry[]> {
  const db = getDb();
  if (db === null) return [];

  const bucketId = getBucketId(modeKey, category);
  const q = query(
    collection(db, "leaderboards", bucketId, "entries"),
    orderBy("wpm", "desc"),
    limit(50),
  );
  const snap = await getDocs(q);
  const out: Mt2LeaderboardEntry[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data() as Mt2LeaderboardEntry;
    if (typeof d.wpm === "number" && typeof d.uid === "string") {
      out.push(d);
    }
  });
  return out;
}
