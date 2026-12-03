import { setConfig } from "../config/setters";
import { getConfig } from "../config/store";
import { navigate } from "../router/navigate";
import { getRoutePage } from "../states/router";
import { showNoticeNotification } from "../states/notifications";
import { isTestActive } from "../test/engine/state";
import { restartTest } from "../test/test-logic";
import { isAnyPopupVisible } from "../utils/misc";
import { openKeyboardSetupModal } from "./modal-state";

let initialized = false;

const TIME_OPTIONS = [15, 30, 60, 120] as const;
const WORD_OPTIONS = [10, 25, 50, 100] as const;
const MODE_CYCLE = ["time", "words", "quote"] as const;

/**
 * Keyboard-first navigation & quick controls for monkeytype2.
 * Uses Alt+key bindings so normal typing and Monkeytype's Tab/Esc/Ctrl+Shift+P
 * shortcuts are never interfered with.
 */
export function initMt2KeyboardNavigation(): void {
  if (initialized) return;
  initialized = true;

  window.addEventListener("keydown", (e: KeyboardEvent) => {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;

    // Avoid firing shortcuts while user is actively mid-test (except Alt+K/L when idle)
    const active = isTestActive();
    const code = e.code;

    // Navigation shortcuts (Alt+1..4)
    if (code === "Digit1") {
      e.preventDefault();
      void navigate({ to: "/" });
      return;
    }
    if (code === "Digit2") {
      e.preventDefault();
      void navigate({ to: "/account" });
      return;
    }
    if (code === "Digit3") {
      e.preventDefault();
      void navigate({ to: "/settings" });
      return;
    }
    if (code === "Digit4") {
      e.preventDefault();
      void navigate({ to: "/about" });
      return;
    }

    if (isAnyPopupVisible()) return;

    // Keyboard quick picker (Alt+K)
    if (code === "KeyK") {
      e.preventDefault();
      openKeyboardSetupModal("list");
      return;
    }

    // Test configuration shortcuts when on the test page and not mid-typing
    if (getRoutePage() !== "test" || active) return;

    if (code === "KeyM") {
      e.preventDefault();
      const idx = MODE_CYCLE.indexOf(
        getConfig.mode as (typeof MODE_CYCLE)[number],
      );
      const next = MODE_CYCLE[(idx + 1) % MODE_CYCLE.length] ?? "time";
      setConfig("mode", next);
      void restartTest();
      showNoticeNotification(`Mode: ${next}`, { durationMs: 1200 });
      return;
    }

    if (code === "KeyT") {
      e.preventDefault();
      if (getConfig.mode === "time") {
        const idx = TIME_OPTIONS.indexOf(
          getConfig.time as (typeof TIME_OPTIONS)[number],
        );
        const next = TIME_OPTIONS[(idx + 1) % TIME_OPTIONS.length] ?? 30;
        setConfig("time", next);
        void restartTest();
        showNoticeNotification(`Time: ${next}s`, { durationMs: 1200 });
      } else if (getConfig.mode === "words") {
        const idx = WORD_OPTIONS.indexOf(
          getConfig.words as (typeof WORD_OPTIONS)[number],
        );
        const next = WORD_OPTIONS[(idx + 1) % WORD_OPTIONS.length] ?? 25;
        setConfig("words", next);
        void restartTest();
        showNoticeNotification(`Words: ${next}`, { durationMs: 1200 });
      }
      return;
    }

    if (code === "KeyP") {
      e.preventDefault();
      const next = !getConfig.punctuation;
      setConfig("punctuation", next);
      void restartTest();
      showNoticeNotification(`Punctuation: ${next ? "on" : "off"}`, {
        durationMs: 1200,
      });
    }
  });
}
