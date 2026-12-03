import { createSignal } from "solid-js";

const STATS_DISCOVERY_KEY = "monkeytype2_stats_discovered_v2";
const KEYBOARD_DISCOVERY_KEY = "monkeytype2_keyboard_discovered_v1";

function loadFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function saveFlag(key: string): void {
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // ignore storage errors
  }
}

const [isStatsDiscovered, setIsStatsDiscovered] = createSignal<boolean>(
  loadFlag(STATS_DISCOVERY_KEY),
);

const [isKeyboardDiscovered, setIsKeyboardDiscovered] = createSignal<boolean>(
  loadFlag(KEYBOARD_DISCOVERY_KEY),
);

export { isStatsDiscovered, isKeyboardDiscovered };

export function markStatsDiscovered(): void {
  if (isStatsDiscovered()) return;
  setIsStatsDiscovered(true);
  saveFlag(STATS_DISCOVERY_KEY);
}

export function markKeyboardDiscovered(): void {
  if (isKeyboardDiscovered()) return;
  setIsKeyboardDiscovered(true);
  saveFlag(KEYBOARD_DISCOVERY_KEY);
}
