import { createSignal } from "solid-js";
import { createStore } from "solid-js/store";

import type { CompletedResult } from "../states/test";
import type { EventLog } from "../test/engine/events/types";
import {
  computeAnalytics,
  extractKeystrokeStatsFromEventLog,
} from "./analytics";
import { getSwitchById, MAX_KEYBOARD_NAME_LENGTH } from "./keyboard-db";
import { MT2_LAYOUTS } from "./layouts";
import type {
  KeyboardFormFactor,
  KeyboardSetup,
  Mt2AccountData,
  Mt2LayoutId,
  Mt2SessionRecord,
} from "./types";

const STORAGE_KEY = "monkeytype2_account_v1";

const DEFAULT_KEYBOARDS: KeyboardSetup[] = [
  {
    id: "kb-kinesis-360",
    name: "Advantage 360",
    brand: "Kinesis",
    formFactor: "split_columnar",
    switchId: "gateron_brown",
    switchName: "Gateron Brown",
    switchColor: "#996642",
    defaultLayout: "qwerty",
    createdAt: Date.now(),
  },
  {
    id: "kb-macbook-magic",
    name: "Magic Keyboard",
    brand: "Apple",
    formFactor: "staggered",
    switchId: "apple_scissor",
    switchName: "Apple Scissor",
    switchColor: "#9ca3af",
    defaultLayout: "qwerty",
    createdAt: Date.now(),
  },
];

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
  };
}

function createDefaultAccount(): Mt2AccountData {
  return {
    version: 1,
    username: "stefgina",
    bio: "per-keyboard typing analytics",
    activeKeyboardId: DEFAULT_KEYBOARDS[0]?.id ?? "kb-kinesis-360",
    activeLayout: "qwerty",
    keyboards: DEFAULT_KEYBOARDS.map((k) => ({ ...k })),
    sessions: [],
  };
}

function loadFromStorage(): Mt2AccountData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.length === 0) return createDefaultAccount();
    const parsed = JSON.parse(raw) as Partial<Mt2AccountData>;
    const keyboards =
      Array.isArray(parsed.keyboards) && parsed.keyboards.length > 0
        ? parsed.keyboards.map((k, idx) => hydrateKeyboard(k, idx))
        : DEFAULT_KEYBOARDS.map((k) => ({ ...k }));
    const activeKeyboard =
      keyboards.find((k) => k.id === parsed.activeKeyboardId) ??
      keyboards[0] ??
      createDefaultAccount().keyboards[0];
    if (activeKeyboard === undefined) return createDefaultAccount();

    return {
      version: 1,
      username:
        typeof parsed.username === "string" && parsed.username.trim().length > 0
          ? parsed.username
          : "stefgina",
      bio:
        typeof parsed.bio === "string"
          ? parsed.bio
          : "per-keyboard typing analytics",
      activeKeyboardId: activeKeyboard.id,
      activeLayout: activeKeyboard.defaultLayout,
      keyboards,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return createDefaultAccount();
  }
}

const [mt2Account, setMt2Account] =
  createStore<Mt2AccountData>(loadFromStorage());

const [lastRecordedSession, setLastRecordedSession] =
  createSignal<Mt2SessionRecord | null>(null);

function persist(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mt2Account));
  } catch (e) {
    console.warn("Failed to persist monkeytype2 account data", e);
  }
}

export { mt2Account, lastRecordedSession };

export function getActiveKeyboard(): KeyboardSetup {
  return (
    mt2Account.keyboards.find((k) => k.id === mt2Account.activeKeyboardId) ??
    mt2Account.keyboards[0] ?? {
      id: "kb-kinesis-360",
      name: "Advantage 360",
      brand: "Kinesis",
      formFactor: "split_columnar",
      switchId: "gateron_brown",
      switchName: "Gateron Brown",
      switchColor: "#996642",
      defaultLayout: "qwerty",
      createdAt: 0,
    }
  );
}

export function setActiveKeyboard(keyboardId: string): void {
  const kb = mt2Account.keyboards.find((k) => k.id === keyboardId);
  if (!kb) return;
  setMt2Account({
    activeKeyboardId: kb.id,
    activeLayout: kb.defaultLayout,
  });
  persist();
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
  };

  setMt2Account("keyboards", [...mt2Account.keyboards, newKb]);
  setMt2Account({
    activeKeyboardId: newKb.id,
    activeLayout: newKb.defaultLayout,
  });
  persist();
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

  setMt2Account("keyboards", remaining);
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

export function recordCompletedTest(
  completedEvent: CompletedResult,
  eventLog: EventLog,
): Mt2SessionRecord {
  const kb = getActiveKeyboard();
  const layout = kb.defaultLayout;
  const { letterStats, spaceStats } =
    extractKeystrokeStatsFromEventLog(eventLog);
  const analytics = computeAnalytics(letterStats, spaceStats, layout);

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
  };

  setMt2Account("sessions", [session, ...mt2Account.sessions]);
  setLastRecordedSession(session);
  persist();
  return session;
}

export function reassignSessionKeyboard(
  sessionId: string,
  newKeyboardId: string,
): void {
  const kb = mt2Account.keyboards.find((k) => k.id === newKeyboardId);
  if (!kb) return;
  const idx = mt2Account.sessions.findIndex((s) => s.id === sessionId);
  if (idx < 0) return;

  setMt2Account("sessions", idx, {
    keyboardId: kb.id,
    keyboardName: kb.name,
  });

  const currentLast = lastRecordedSession();
  if (currentLast?.id === sessionId) {
    setLastRecordedSession({
      ...currentLast,
      keyboardId: kb.id,
      keyboardName: kb.name,
    });
  }
  persist();
}

export function deleteSession(sessionId: string): void {
  setMt2Account(
    "sessions",
    mt2Account.sessions.filter((s) => s.id !== sessionId),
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
  if (
    keyboardId !== undefined &&
    keyboardId.length > 0 &&
    keyboardId !== "all"
  ) {
    setMt2Account(
      "sessions",
      mt2Account.sessions.filter((s) => s.keyboardId !== keyboardId),
    );
    if (lastRecordedSession()?.keyboardId === keyboardId) {
      setLastRecordedSession(null);
    }
  } else {
    setMt2Account("sessions", []);
    setLastRecordedSession(null);
  }
  persist();
}
