import { createSignal } from "solid-js";
import { createStore, reconcile, unwrap } from "solid-js/store";

import type { CompletedResult } from "../states/test";
import type { EventLog } from "../test/engine/events/types";
import {
  computeAnalytics,
  extractKeystrokeStatsFromEventLog,
} from "./analytics";
import { getSwitchById, MAX_KEYBOARD_NAME_LENGTH } from "./keyboard-db";
import { MT2_LAYOUTS } from "./layouts";
import { trackMt2Event } from "./site-analytics";
import type {
  KeyboardFormFactor,
  KeyboardSetup,
  Mt2AccountData,
  Mt2LayoutId,
  Mt2SessionRecord,
} from "./types";

const STORAGE_KEY = "monkeytype2_account_v1";

function detectDefaultKeyboard(): KeyboardSetup {
  const now = Date.now();
  let platform = "";
  if (typeof navigator !== "undefined") {
    const navWithUad = navigator as Navigator & {
      userAgentData?: { platform?: string };
    };
    platform = (
      navWithUad.userAgentData?.platform ??
      navigator.platform ??
      navigator.userAgent ??
      ""
    ).toLowerCase();
  }

  if (platform.includes("mac") || platform.includes("darwin")) {
    return {
      id: "kb-default-mac",
      name: "Mac Keyboard",
      brand: "Apple",
      formFactor: "staggered",
      switchId: "apple_scissor",
      switchName: "Apple Scissor",
      switchColor: "#9ca3af",
      defaultLayout: "qwerty",
      createdAt: now,
    };
  }

  if (platform.includes("win")) {
    return {
      id: "kb-default-windows",
      name: "Standard Keyboard",
      brand: "Windows",
      formFactor: "staggered",
      switchId: "laptop_membrane",
      switchName: "Laptop / Scissor",
      switchColor: "#71717a",
      defaultLayout: "qwerty",
      createdAt: now,
    };
  }

  if (
    platform.includes("linux") ||
    platform.includes("x11") ||
    platform.includes("cros")
  ) {
    return {
      id: "kb-default-linux",
      name: "Standard Keyboard",
      brand: "Linux",
      formFactor: "staggered",
      switchId: "laptop_membrane",
      switchName: "Laptop / Scissor",
      switchColor: "#71717a",
      defaultLayout: "qwerty",
      createdAt: now,
    };
  }

  return {
    id: "kb-default",
    name: "Keyboard",
    brand: "Standard",
    formFactor: "staggered",
    switchId: "laptop_membrane",
    switchName: "Laptop / Scissor",
    switchColor: "#71717a",
    defaultLayout: "qwerty",
    createdAt: now,
  };
}

function getDefaultKeyboards(): KeyboardSetup[] {
  return [detectDefaultKeyboard()];
}

function clampKeyboardName(raw: string): string {
  return raw.trim().slice(0, MAX_KEYBOARD_NAME_LENGTH);
}

function stripDuplicateBrand(brand: string, model: string): string {
  const b = brand.trim();
  const m = model.trim();
  if (!b || !m) return m;
  if (m.toLowerCase().startsWith(`${b.toLowerCase()} `)) {
    return m.slice(b.length + 1).trim();
  }
  return m;
}

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed !== undefined && trimmed.length > 0 ? trimmed : undefined;
}

function hydrateKeyboard(
  raw: Partial<KeyboardSetup>,
  idx: number,
): KeyboardSetup {
  const rawName = nonEmpty(raw.name) ?? `Keyboard ${idx + 1}`;
  const lower = rawName.toLowerCase();
  const inferredBrand =
    nonEmpty(raw.brand) ??
    (lower.includes("kinesis") || lower.includes("advantage")
      ? "Kinesis"
      : lower.includes("macbook") ||
          lower.includes("apple") ||
          lower.includes("magic")
        ? "Apple"
        : "Custom");

  let normalizedModel = stripDuplicateBrand(inferredBrand, rawName);
  if (
    raw.id === "kb-kinesis-360" &&
    (normalizedModel === "360" || normalizedModel === "Advantage360")
  ) {
    normalizedModel = "Advantage 360";
  }
  if (
    raw.id === "kb-macbook-magic" &&
    (normalizedModel === "MacBook Magic" ||
      normalizedModel === "MacBook Magic Keyboard")
  ) {
    normalizedModel = "Magic Keyboard";
  }
  const name = clampKeyboardName(normalizedModel);
  const inferredFormFactor: KeyboardFormFactor =
    raw.formFactor ??
    (lower.includes("kinesis") ||
    lower.includes("advantage") ||
    lower.includes("corne") ||
    lower.includes("voyager") ||
    lower.includes("moonlander") ||
    lower.includes("glove") ||
    lower.includes("ergodox") ||
    lower.includes("defy")
      ? "split_columnar"
      : lower.includes("planck") ||
          lower.includes("preonic") ||
          lower.includes("ortho")
        ? "ortholinear"
        : lower.includes("alice") || lower.includes("arisu")
          ? "alice"
          : lower.includes("split") || lower.includes("raise")
            ? "split_staggered"
            : "staggered");

  const sw = getSwitchById(
    raw.switchId ??
      (inferredBrand === "Apple" ? "apple_scissor" : "gateron_brown"),
  );

  const layout: Mt2LayoutId =
    raw.defaultLayout && raw.defaultLayout in MT2_LAYOUTS
      ? raw.defaultLayout
      : "qwerty";

  return {
    id: nonEmpty(raw.id) ?? `kb-${Date.now()}-${idx}`,
    name,
    brand: inferredBrand,
    formFactor: inferredFormFactor,
    switchId: nonEmpty(raw.switchId) ?? sw.id,
    switchName: nonEmpty(raw.switchName) ?? sw.name,
    switchColor: nonEmpty(raw.switchColor) ?? sw.color,
    defaultLayout: layout,
    notes: raw.notes,
    createdAt: raw.createdAt ?? Date.now(),
    updatedAt: raw.updatedAt,
  };
}

function createDefaultAccount(): Mt2AccountData {
  const defaults = getDefaultKeyboards();
  return {
    version: 1,
    username: "guest",
    bio: "per-keyboard typing analytics",
    activeKeyboardId: defaults[0]?.id ?? "kb-default",
    activeLayout: "qwerty",
    keyboards: defaults,
    sessions: [],
    deletedKeyboardIds: [],
    deletedSessionIds: [],
  };
}

function isUntouchedLegacyDefaults(
  keyboards: KeyboardSetup[],
  sessions: Mt2SessionRecord[],
): boolean {
  if (sessions.length > 0) return false;
  if (keyboards.length !== 2) return false;
  const ids = new Set(keyboards.map((k) => k.id));
  if (!ids.has("kb-kinesis-360") || !ids.has("kb-macbook-magic")) return false;
  return keyboards.every((k) => k.updatedAt === undefined);
}

function loadFromStorage(): Mt2AccountData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.length === 0) return createDefaultAccount();
    const parsed = JSON.parse(raw) as Partial<Mt2AccountData>;
    const sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
    const hydratedKeyboards =
      Array.isArray(parsed.keyboards) && parsed.keyboards.length > 0
        ? parsed.keyboards.map((k, idx) => hydrateKeyboard(k, idx))
        : getDefaultKeyboards();

    const migratedLegacy = isUntouchedLegacyDefaults(
      hydratedKeyboards,
      sessions,
    );
    const keyboards = migratedLegacy
      ? getDefaultKeyboards()
      : hydratedKeyboards;
    const matchedActive = migratedLegacy
      ? keyboards[0]
      : keyboards.find((k) => k.id === parsed.activeKeyboardId);

    const result: Mt2AccountData = {
      version: 1,
      username:
        typeof parsed.username === "string" &&
        parsed.username.trim().length > 0 &&
        !(migratedLegacy && parsed.username === "stefgina")
          ? parsed.username
          : "guest",
      bio:
        typeof parsed.bio === "string"
          ? parsed.bio
          : "per-keyboard typing analytics",
      activeKeyboardId: matchedActive?.id ?? "",
      activeLayout: matchedActive?.defaultLayout ?? "qwerty",
      keyboards,
      sessions,
      deletedKeyboardIds: Array.isArray(parsed.deletedKeyboardIds)
        ? parsed.deletedKeyboardIds
        : [],
      deletedSessionIds: Array.isArray(parsed.deletedSessionIds)
        ? parsed.deletedSessionIds
        : [],
    };
    if (migratedLegacy) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
    }
    return result;
  } catch {
    return createDefaultAccount();
  }
}

const [mt2Account, setMt2Account] =
  createStore<Mt2AccountData>(loadFromStorage());

const [lastRecordedSession, setLastRecordedSession] =
  createSignal<Mt2SessionRecord | null>(null);

const persistListeners = new Set<() => void>();

export function subscribeMt2Persist(listener: () => void): () => void {
  persistListeners.add(listener);
  return () => {
    persistListeners.delete(listener);
  };
}

function writeStorageOnly(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mt2Account));
  } catch (e) {
    console.warn("Failed to persist monkeytype2 account data", e);
  }
}

function persist(): void {
  writeStorageOnly();
  for (const listener of persistListeners) {
    listener();
  }
}

export { mt2Account, lastRecordedSession };

export function isKeyboardSelected(): boolean {
  return (
    mt2Account.activeKeyboardId.length > 0 &&
    mt2Account.keyboards.some((k) => k.id === mt2Account.activeKeyboardId)
  );
}

export function getActiveKeyboard(): KeyboardSetup {
  return (
    mt2Account.keyboards.find((k) => k.id === mt2Account.activeKeyboardId) ??
    mt2Account.keyboards[0] ??
    detectDefaultKeyboard()
  );
}

export function setActiveKeyboard(keyboardId: string): void {
  if (keyboardId.length === 0) {
    setMt2Account("activeKeyboardId", "");
    persist();
    return;
  }
  const kb = mt2Account.keyboards.find((k) => k.id === keyboardId);
  if (!kb) return;
  setMt2Account({
    activeKeyboardId: kb.id,
    activeLayout: kb.defaultLayout,
  });
  persist();
  trackMt2Event("keyboard_selected", {
    brand: kb.brand,
    model: kb.name,
    form_factor: kb.formFactor,
  });
}

export function setActiveLayout(layoutId: Mt2LayoutId): void {
  if (!(layoutId in MT2_LAYOUTS)) return;
  const activeKbIndex = mt2Account.keyboards.findIndex(
    (k) => k.id === mt2Account.activeKeyboardId,
  );
  setMt2Account("activeLayout", layoutId);
  if (activeKbIndex >= 0) {
    setMt2Account("keyboards", activeKbIndex, "defaultLayout", layoutId);
  }
  persist();
}

export type AddKeyboardInput = {
  name: string;
  brand: string;
  formFactor: KeyboardFormFactor;
  switchId: string;
  switchName?: string;
  switchColor?: string;
  defaultLayout: Mt2LayoutId;
  notes?: string;
};

export function addKeyboard(input: AddKeyboardInput): KeyboardSetup | null {
  const brand = input.brand.trim() || "Custom";
  const trimmed = clampKeyboardName(stripDuplicateBrand(brand, input.name));
  if (trimmed.length === 0) return null;

  const sw = getSwitchById(input.switchId);
  const customSwitchName = nonEmpty(input.switchName);
  const newKb: KeyboardSetup = {
    id: `kb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    brand,
    formFactor: input.formFactor,
    switchId: nonEmpty(input.switchId) ?? sw.id,
    switchName: customSwitchName ?? sw.name,
    switchColor: nonEmpty(input.switchColor) ?? sw.color,
    defaultLayout: input.defaultLayout,
    notes: nonEmpty(input.notes),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  setMt2Account("keyboards", [...mt2Account.keyboards, newKb]);
  setMt2Account({
    activeKeyboardId: newKb.id,
    activeLayout: newKb.defaultLayout,
  });
  persist();
  trackMt2Event("keyboard_added", {
    brand: newKb.brand,
    model: newKb.name,
    form_factor: newKb.formFactor,
    layout: newKb.defaultLayout,
  });
  return newKb;
}

export function updateKeyboard(
  id: string,
  patch: Partial<
    Pick<
      KeyboardSetup,
      | "name"
      | "brand"
      | "formFactor"
      | "switchId"
      | "switchName"
      | "switchColor"
      | "defaultLayout"
      | "notes"
    >
  >,
): void {
  const idx = mt2Account.keyboards.findIndex((k) => k.id === id);
  if (idx < 0) return;

  const nextBrand =
    nonEmpty(patch.brand) ?? mt2Account.keyboards[idx]?.brand ?? "Custom";
  const trimmedName =
    patch.name !== undefined && patch.name.length > 0
      ? clampKeyboardName(stripDuplicateBrand(nextBrand, patch.name))
      : undefined;
  const sw =
    patch.switchId !== undefined &&
    patch.switchId.length > 0 &&
    patch.switchId !== "custom"
      ? getSwitchById(patch.switchId)
      : undefined;

  setMt2Account("keyboards", idx, (prev) => ({
    ...prev,
    name:
      trimmedName !== undefined && trimmedName.length > 0
        ? trimmedName
        : prev.name,
    brand: nonEmpty(patch.brand) ?? prev.brand,
    formFactor: patch.formFactor ?? prev.formFactor,
    switchId: patch.switchId ?? prev.switchId,
    switchName:
      patch.switchName !== undefined
        ? (nonEmpty(patch.switchName) ?? prev.switchName)
        : (sw?.name ?? prev.switchName),
    switchColor: patch.switchColor ?? sw?.color ?? prev.switchColor,
    defaultLayout: patch.defaultLayout ?? prev.defaultLayout,
    notes: patch.notes !== undefined ? nonEmpty(patch.notes) : prev.notes,
    updatedAt: Date.now(),
  }));

  if (trimmedName !== undefined && trimmedName.length > 0) {
    setMt2Account(
      "sessions",
      (s) => s.keyboardId === id,
      "keyboardName",
      trimmedName,
    );
  }
  if (id === mt2Account.activeKeyboardId && patch.defaultLayout) {
    setMt2Account("activeLayout", patch.defaultLayout);
  }
  persist();
}

export function deleteKeyboard(id: string): boolean {
  if (mt2Account.keyboards.length <= 1) return false;
  const remaining = mt2Account.keyboards.filter((k) => k.id !== id);
  if (remaining.length === mt2Account.keyboards.length) return false;

  const prevDeleted = mt2Account.deletedKeyboardIds ?? [];
  setMt2Account({
    keyboards: remaining,
    deletedKeyboardIds: [...new Set([id, ...prevDeleted])].slice(0, 500),
  });
  if (mt2Account.activeKeyboardId === id && remaining[0]) {
    setMt2Account({
      activeKeyboardId: remaining[0].id,
      activeLayout: remaining[0].defaultLayout,
    });
  }
  persist();
  return true;
}

export function updateAccountProfile(username: string, bio: string): void {
  const trimmed = username.trim();
  setMt2Account({
    username: trimmed.length > 0 ? trimmed : mt2Account.username,
    bio: bio.trim(),
  });
  persist();
}

export function getPreviousCategoryBestWpm(
  completedEvent: CompletedResult,
): number | null {
  const kb = getActiveKeyboard();
  let best: number | null = null;
  for (const s of mt2Account.sessions) {
    if (
      s.keyboardId === kb.id &&
      s.mode === completedEvent.mode &&
      s.mode2 === completedEvent.mode2 &&
      s.punctuation === completedEvent.punctuation &&
      s.numbers === completedEvent.numbers &&
      s.language === completedEvent.language
    ) {
      if (best === null || s.wpm > best) {
        best = s.wpm;
      }
    }
  }
  return best;
}

export function recordCompletedTest(
  completedEvent: CompletedResult,
  eventLog: EventLog,
): Mt2SessionRecord {
  const kb = getActiveKeyboard();
  const layout = kb.defaultLayout;
  const { letterStats, spaceStats, patternStats, wordStats } =
    extractKeystrokeStatsFromEventLog(eventLog);
  const analytics = computeAnalytics(
    letterStats,
    spaceStats,
    layout,
    patternStats,
    wordStats,
  );

  const session: Mt2SessionRecord = {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: completedEvent.timestamp || Date.now(),
    keyboardId: kb.id,
    keyboardName: kb.name,
    layout,
    mode: completedEvent.mode,
    mode2: completedEvent.mode2,
    language: completedEvent.language,
    punctuation: completedEvent.punctuation,
    numbers: completedEvent.numbers,
    wpm: completedEvent.wpm,
    rawWpm: completedEvent.rawWpm,
    acc: completedEvent.acc,
    consistency: completedEvent.consistency,
    testDuration: completedEvent.testDuration,
    charStats: [...completedEvent.charStats] as [
      number,
      number,
      number,
      number,
    ],
    leftWpm:
      analytics.leftHand.wpm !== null
        ? Math.round(analytics.leftHand.wpm * 10) / 10
        : null,
    rightWpm:
      analytics.rightHand.wpm !== null
        ? Math.round(analytics.rightHand.wpm * 10) / 10
        : null,
    leftAcc:
      analytics.leftHand.accuracy !== null
        ? Math.round(analytics.leftHand.accuracy * 10) / 10
        : null,
    rightAcc:
      analytics.rightHand.accuracy !== null
        ? Math.round(analytics.rightHand.accuracy * 10) / 10
        : null,
    leftSharePct: analytics.handBalance.leftSharePct,
    rightSharePct: analytics.handBalance.rightSharePct,
    letterStats,
    spaceStats,
    patternStats,
    wordStats,
  };

  const nextSessions = [
    session,
    ...unwrap(mt2Account.sessions).map((s) => structuredClone(s)),
  ];
  setMt2Account("sessions", reconcile(nextSessions, { key: "id" }));
  setLastRecordedSession(session);
  persist();
  trackMt2Event("test_completed", {
    mode: session.mode,
    mode2: session.mode2,
    wpm: Math.round(session.wpm),
    acc: Math.round(session.acc),
    keyboard_brand: kb.brand,
    form_factor: kb.formFactor,
    layout: session.layout,
  });
  return session;
}

export function reassignSessionKeyboard(
  sessionId: string,
  newKeyboardId: string,
): void {
  reassignSessionsKeyboard([sessionId], newKeyboardId);
}

export function reassignSessionsKeyboard(
  sessionIds: readonly string[],
  newKeyboardId: string,
): void {
  if (sessionIds.length === 0) return;
  const kb = mt2Account.keyboards.find((k) => k.id === newKeyboardId);
  if (!kb) return;
  const idSet = new Set(sessionIds);
  const now = Date.now();

  const nextSessions = unwrap(mt2Account.sessions).map((s) => {
    const clone = structuredClone(s);
    if (idSet.has(clone.id)) {
      clone.keyboardId = kb.id;
      clone.keyboardName = kb.name;
      clone.updatedAt = now;
    }
    return clone;
  });

  setMt2Account("sessions", reconcile(nextSessions, { key: "id" }));

  const currentLast = lastRecordedSession();
  if (currentLast !== null && idSet.has(currentLast.id)) {
    setLastRecordedSession({
      ...currentLast,
      keyboardId: kb.id,
      keyboardName: kb.name,
      updatedAt: now,
    });
  }
  persist();
}

export function deleteSession(sessionId: string): void {
  const prevDeleted = unwrap(mt2Account.deletedSessionIds) ?? [];
  const nextSessions = unwrap(mt2Account.sessions)
    .filter((s) => s.id !== sessionId)
    .map((s) => structuredClone(s));
  setMt2Account("sessions", reconcile(nextSessions, { key: "id" }));
  setMt2Account(
    "deletedSessionIds",
    reconcile([...new Set([sessionId, ...prevDeleted])].slice(0, 500)),
  );
  if (lastRecordedSession()?.id === sessionId) {
    setLastRecordedSession(null);
  }
  persist();
}

export function exportMt2Json(): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: "monkeytype2",
    author: "Stefanos Ginargyros (@stefgina)",
    account: mt2Account,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `monkeytype2-stats-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function resetMt2Data(keyboardId?: string): void {
  const prevDeleted = unwrap(mt2Account.deletedSessionIds) ?? [];
  const currentSessions = unwrap(mt2Account.sessions);
  if (
    keyboardId !== undefined &&
    keyboardId.length > 0 &&
    keyboardId !== "all"
  ) {
    const removedIds = currentSessions
      .filter((s) => s.keyboardId === keyboardId)
      .map((s) => s.id);
    const nextSessions = currentSessions
      .filter((s) => s.keyboardId !== keyboardId)
      .map((s) => structuredClone(s));
    setMt2Account("sessions", reconcile(nextSessions, { key: "id" }));
    setMt2Account(
      "deletedSessionIds",
      reconcile([...new Set([...removedIds, ...prevDeleted])].slice(0, 500)),
    );
    if (lastRecordedSession()?.keyboardId === keyboardId) {
      setLastRecordedSession(null);
    }
  } else {
    const removedIds = currentSessions.map((s) => s.id);
    setMt2Account("sessions", reconcile([], { key: "id" }));
    setMt2Account(
      "deletedSessionIds",
      reconcile([...new Set([...removedIds, ...prevDeleted])].slice(0, 500)),
    );
    setLastRecordedSession(null);
  }
  persist();
}

export function getMt2Snapshot(): Mt2AccountData {
  return structuredClone(unwrap(mt2Account));
}

export function mergeMt2AccountData(
  local: Mt2AccountData,
  remote: Partial<Mt2AccountData>,
): Mt2AccountData {
  const deletedKbSet = new Set([
    ...(local.deletedKeyboardIds ?? []),
    ...(remote.deletedKeyboardIds ?? []),
  ]);
  const deletedSessSet = new Set([
    ...(local.deletedSessionIds ?? []),
    ...(remote.deletedSessionIds ?? []),
  ]);

  const kbMap = new Map<string, KeyboardSetup>();
  for (const rawKb of remote.keyboards ?? []) {
    const kb = hydrateKeyboard(rawKb, kbMap.size);
    if (!deletedKbSet.has(kb.id)) {
      kbMap.set(kb.id, kb);
    }
  }
  for (const kb of local.keyboards) {
    if (deletedKbSet.has(kb.id)) continue;
    const existing = kbMap.get(kb.id);
    if (existing === undefined) {
      kbMap.set(kb.id, kb);
    } else {
      const localTs = kb.updatedAt ?? kb.createdAt;
      const remoteTs = existing.updatedAt ?? existing.createdAt;
      if (localTs >= remoteTs) {
        kbMap.set(kb.id, kb);
      }
    }
  }

  let mergedKeyboards = [...kbMap.values()];
  if (mergedKeyboards.length === 0) {
    mergedKeyboards = getDefaultKeyboards();
  }

  const sessMap = new Map<string, Mt2SessionRecord>();
  for (const s of remote.sessions ?? []) {
    if (typeof s.id === "string" && !deletedSessSet.has(s.id)) {
      sessMap.set(s.id, s);
    }
  }
  for (const s of local.sessions) {
    if (deletedSessSet.has(s.id)) continue;
    const existing = sessMap.get(s.id);
    if (existing === undefined) {
      sessMap.set(s.id, s);
    } else {
      const localTs = s.updatedAt ?? s.timestamp;
      const remoteTs = existing.updatedAt ?? existing.timestamp;
      if (localTs >= remoteTs) {
        sessMap.set(s.id, s);
      }
    }
  }

  const mergedSessions = [...sessMap.values()].sort(
    (a, b) => b.timestamp - a.timestamp,
  );

  // If local machine had zero sessions and remote has activeKeyboardId, adopt remote's active keyboard
  const preferredActiveId =
    local.activeKeyboardId.length === 0 &&
    typeof remote.activeKeyboardId === "string" &&
    mergedKeyboards.some((k) => k.id === remote.activeKeyboardId)
      ? remote.activeKeyboardId
      : local.activeKeyboardId;

  const activeKb = mergedKeyboards.find((k) => k.id === preferredActiveId);

  return {
    version: 1,
    username: local.username,
    bio: local.bio,
    activeKeyboardId: activeKb?.id ?? "",
    activeLayout: activeKb?.defaultLayout ?? "qwerty",
    keyboards: mergedKeyboards,
    sessions: mergedSessions,
    deletedKeyboardIds: [...deletedKbSet].slice(0, 500),
    deletedSessionIds: [...deletedSessSet].slice(0, 500),
  };
}

export function applyCloudMergedData(merged: Mt2AccountData): void {
  setMt2Account(reconcile(merged));
  writeStorageOnly();
}
