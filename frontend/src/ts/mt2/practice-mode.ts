import { createSignal } from "solid-js";

import { aggregateSessionKeyStats, computeAnalytics } from "./analytics";
import { getActiveKeyboard, mt2Account } from "./store";

export type Mt2PracticeMode = "off" | "self_improvement" | "training";

const [practiceMode, setPracticeMode] = createSignal<Mt2PracticeMode>("off");

export { practiceMode, setPracticeMode };

export function togglePracticeMode(
  mode: "self_improvement" | "training",
): void {
  setPracticeMode((current) => (current === mode ? "off" : mode));
}

export function isUnscoredPracticeMode(): boolean {
  return practiceMode() !== "off";
}

/**
 * Builds a weighted word pool targeting the user's slowest & most missed words,
 * overlapping 2-letter patterns (bigrams), and individual keys for the active keyboard
 * (falling back to all sessions if the active keyboard has no recorded tests yet).
 */
export function buildSelfImprovementWordList(
  baseWords: readonly string[],
): string[] {
  if (baseWords.length === 0) return [];

  const kb = getActiveKeyboard();
  const kbSessions = mt2Account.sessions.filter((s) => s.keyboardId === kb.id);
  const targetSessions =
    kbSessions.length > 0 ? kbSessions : mt2Account.sessions;

  if (targetSessions.length === 0) {
    return [...baseWords];
  }

  const agg = aggregateSessionKeyStats(targetSessions);
  const analytics = computeAnalytics(
    agg.letterStats,
    agg.spaceStats,
    kb.defaultLayout,
    agg.patternStats,
    agg.wordStats,
  );

  const weakWords = new Set<string>();
  for (const w of analytics.allMissedWords.slice(0, 12)) {
    weakWords.add(w.text.toLowerCase());
  }
  for (const w of analytics.statisticallySlowWords.slice(0, 12)) {
    weakWords.add(w.text.toLowerCase());
  }

  const weakPatterns = new Set<string>();
  for (const p of analytics.allMissedPatterns.slice(0, 10)) {
    weakPatterns.add(p.text.toLowerCase());
  }
  for (const p of analytics.statisticallySlowPatterns.slice(0, 10)) {
    weakPatterns.add(p.text.toLowerCase());
  }

  const weakKeys = new Set<string>();
  for (const k of analytics.allMissedKeys.slice(0, 6)) {
    weakKeys.add(k.key.toLowerCase());
  }
  for (const k of analytics.statisticallySlowKeys.slice(0, 6)) {
    weakKeys.add(k.key.toLowerCase());
  }

  if (weakWords.size === 0 && weakPatterns.size === 0 && weakKeys.size === 0) {
    return [...baseWords];
  }

  // Deduplicate candidate pool: language dictionary + any weak words the user struggled on
  const candidateMap = new Map<string, string>();
  for (const w of baseWords) {
    const clean = w.trim();
    if (clean.length > 0) {
      candidateMap.set(clean.toLowerCase(), clean);
    }
  }
  for (const w of weakWords) {
    if (w.length >= 2 && !candidateMap.has(w)) {
      candidateMap.set(w, w);
    }
  }

  const scored: { word: string; score: number }[] = [];
  for (const [lower, original] of candidateMap.entries()) {
    let score = 0;

    if (weakWords.has(lower)) {
      score += 8;
    }

    if (weakPatterns.size > 0 && lower.length >= 2) {
      for (let i = 0; i < lower.length - 1; i += 1) {
        const bg = lower.slice(i, i + 2);
        if (weakPatterns.has(bg)) {
          score += 4.5;
        }
      }
    }

    if (weakKeys.size > 0) {
      const seenKeys = new Set<string>();
      for (const ch of lower) {
        if (weakKeys.has(ch) && !seenKeys.has(ch)) {
          seenKeys.add(ch);
          score += 1.5;
        }
      }
    }

    if (score > 0) {
      scored.push({ word: original, score });
    }
  }

  if (scored.length < 8) {
    return [...baseWords];
  }

  scored.sort((a, b) => b.score - a.score);
  const topTargeted = scored.slice(0, 50);

  // Build weighted list so top weak words/patterns appear more frequently,
  // plus a small mix of normal dictionary words to keep runs varied and natural.
  const weightedPool: string[] = [];
  for (let i = 0; i < topTargeted.length; i += 1) {
    const item = topTargeted[i];
    if (item === undefined) continue;
    const weight = i < 12 ? 3 : i < 28 ? 2 : 1;
    for (let r = 0; r < weight; r += 1) {
      weightedPool.push(item.word);
    }
  }

  const fillerCount = Math.min(15, baseWords.length);
  for (let i = 0; i < fillerCount; i += 1) {
    const idx = Math.floor(Math.random() * baseWords.length);
    const w = baseWords[idx];
    if (w !== undefined) {
      weightedPool.push(w);
    }
  }

  return weightedPool;
}
