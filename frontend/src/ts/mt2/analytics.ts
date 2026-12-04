import type { EventLog } from "../test/engine/events/types";
import { getMt2Layout } from "./layouts";
import type {
  ComputedAnalytics,
  HandBalance,
  HandMetrics,
  KeyboardSetup,
  KeyboardSummaryStats,
  LatencyDistribution,
  LetterMetrics,
  Mt2LayoutId,
  Mt2SessionRecord,
  PersonalBestEntry,
  RawKeyAccumulator,
  SequenceMetrics,
  SpaceMetrics,
} from "./types";

export const ALL_LETTERS = [
  "a",
  "b",
  "c",
  "d",
  "e",
  "f",
  "g",
  "h",
  "i",
  "j",
  "k",
  "l",
  "m",
  "n",
  "o",
  "p",
  "q",
  "r",
  "s",
  "t",
  "u",
  "v",
  "w",
  "x",
  "y",
  "z",
] as const;

export const TRACKED_SYMBOLS = [
  ",",
  ".",
  ";",
  "'",
  "/",
  "-",
  ":",
  "!",
] as const;

export const ALL_TRACKED_KEYS = [...ALL_LETTERS, ...TRACKED_SYMBOLS] as const;

const TRACKED_KEY_SET = new Set<string>(ALL_TRACKED_KEYS);

const SHIFTED_SYMBOL_MAP: Record<string, string> = {
  '"': "'",
  "?": "/",
  "<": ",",
  ">": ".",
  _: "-",
};

export const MAX_RECORDABLE_LATENCY_MS = 4000;

export function createEmptyAccumulator(): RawKeyAccumulator {
  return {
    hits: 0,
    misses: 0,
    totalLatencyMs: 0,
    latencyCount: 0,
  };
}

export function createEmptyLetterStats(): Record<string, RawKeyAccumulator> {
  const map: Record<string, RawKeyAccumulator> = {};
  for (const key of ALL_TRACKED_KEYS) {
    map[key] = createEmptyAccumulator();
  }
  return map;
}

export function normalizeTrackedKey(char: string): string | null {
  if (char.length !== 1) return null;
  const lower = char.toLowerCase();
  if (TRACKED_KEY_SET.has(lower)) return lower;
  const mapped = SHIFTED_SYMBOL_MAP[char];
  if (mapped !== undefined && TRACKED_KEY_SET.has(mapped)) return mapped;
  return null;
}

export function isTrackedLetter(char: string): boolean {
  return normalizeTrackedKey(char) !== null;
}

export function mergeAccumulator(
  base: RawKeyAccumulator,
  delta: RawKeyAccumulator,
): RawKeyAccumulator {
  return {
    hits: base.hits + delta.hits,
    misses: base.misses + delta.misses,
    totalLatencyMs: base.totalLatencyMs + delta.totalLatencyMs,
    latencyCount: base.latencyCount + delta.latencyCount,
  };
}

export function mergeLetterStats(
  base: Record<string, RawKeyAccumulator>,
  delta: Record<string, RawKeyAccumulator>,
): Record<string, RawKeyAccumulator> {
  const merged = createEmptyLetterStats();
  for (const key of ALL_TRACKED_KEYS) {
    merged[key] = mergeAccumulator(
      base[key] ?? createEmptyAccumulator(),
      delta[key] ?? createEmptyAccumulator(),
    );
  }
  return merged;
}

function mergeDynamicStats(
  target: Record<string, RawKeyAccumulator>,
  source: Record<string, RawKeyAccumulator> | undefined,
): void {
  if (source === undefined) return;
  for (const [key, delta] of Object.entries(source)) {
    const existing = target[key];
    target[key] =
      existing === undefined ? { ...delta } : mergeAccumulator(existing, delta);
  }
}

export function aggregateSessionKeyStats(
  sessions: readonly Mt2SessionRecord[],
): {
  letterStats: Record<string, RawKeyAccumulator>;
  spaceStats: RawKeyAccumulator;
  patternStats: Record<string, RawKeyAccumulator>;
  wordStats: Record<string, RawKeyAccumulator>;
} {
  let letterStats = createEmptyLetterStats();
  let spaceStats = createEmptyAccumulator();
  const patternStats: Record<string, RawKeyAccumulator> = {};
  const wordStats: Record<string, RawKeyAccumulator> = {};

  for (const session of sessions) {
    letterStats = mergeLetterStats(letterStats, session.letterStats);
    spaceStats = mergeAccumulator(spaceStats, session.spaceStats);
    mergeDynamicStats(patternStats, session.patternStats);
    mergeDynamicStats(wordStats, session.wordStats);
  }

  return { letterStats, spaceStats, patternStats, wordStats };
}

export function latencyToWpm(avgLatencyMs: number | null): number | null {
  if (avgLatencyMs === null || avgLatencyMs <= 0) return null;
  return 12000 / avgLatencyMs;
}

export function computeAccuracy(hits: number, misses: number): number | null {
  const total = hits + misses;
  if (total === 0) return null;
  return (hits / total) * 100;
}

function normalizePatternChar(char: string | undefined): string | null {
  if (char?.length !== 1) return null;
  const lower = char.toLowerCase();
  return lower >= "a" && lower <= "z" ? lower : null;
}

function normalizeTrackedWord(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.length < 2) return null;
  return cleaned;
}

/**
 * Extracts granular per-letter (a-z), spacebar (thumb), overlapping 2-letter
 * pattern (bigram), and per-word hit/miss/latency accumulators directly from
 * Monkeytype's high-precision EventLog.
 */
export function extractKeystrokeStatsFromEventLog(eventLog: EventLog): {
  letterStats: Record<string, RawKeyAccumulator>;
  spaceStats: RawKeyAccumulator;
  patternStats: Record<string, RawKeyAccumulator>;
  wordStats: Record<string, RawKeyAccumulator>;
} {
  const letterStats = createEmptyLetterStats();
  const spaceStats = createEmptyAccumulator();
  const patternStats: Record<string, RawKeyAccumulator> = {};
  const wordStats: Record<string, RawKeyAccumulator> = {};

  type WordInstance = {
    word: string;
    correctChars: number;
    misses: number;
    totalLatencyMs: number;
    latencyCount: number;
  };
  const wordInstances = new Map<number, WordInstance>();

  let lastValidTimeMs: number | null = null;
  let lastValidWordIndex: number | null = null;
  let lastValidCharIndex: number | null = null;
  const targetWords = eventLog.context.targetWords;

  const getWordInstance = (
    wordIndex: number,
    targetWord: string,
  ): WordInstance | null => {
    const normalized = normalizeTrackedWord(targetWord);
    if (normalized === null) return null;
    let inst = wordInstances.get(wordIndex);
    if (inst === undefined) {
      inst = {
        word: normalized,
        correctChars: 0,
        misses: 0,
        totalLatencyMs: 0,
        latencyCount: 0,
      };
      wordInstances.set(wordIndex, inst);
    }
    return inst;
  };

  for (const event of eventLog.events) {
    if (event.type !== "input") continue;
    const data = event.data;
    if (data.automatic === true) continue;
    if (!("data" in data)) continue; // skip delete events

    const timestamp = event.testMs;
    const targetWord = targetWords[data.wordIndex] ?? "";

    // Spacebar advancing to the next word (tracked separately as thumb)
    if (data.commitsWord === true) {
      spaceStats.hits += 1;
      if (lastValidTimeMs !== null) {
        const delta = timestamp - lastValidTimeMs;
        if (delta > 0 && delta <= MAX_RECORDABLE_LATENCY_MS) {
          spaceStats.totalLatencyMs += delta;
          spaceStats.latencyCount += 1;
        }
      }
      lastValidTimeMs = timestamp;
      lastValidWordIndex = null;
      lastValidCharIndex = null;
      continue;
    }

    const typed = data.data;
    if (typed.length === 0) continue;

    // For normal single-character typing, compare against expected char at charIndex
    const expected = targetWord[data.charIndex];
    const prevExpected =
      data.charIndex > 0 ? targetWord[data.charIndex - 1] : undefined;
    const prevLetter = normalizePatternChar(prevExpected);
    const currLetter = normalizePatternChar(expected);
    const bigram =
      prevLetter !== null && currLetter !== null
        ? `${prevLetter}${currLetter}`
        : null;

    if (data.correct) {
      const rawChar = expected ?? typed[0] ?? "";
      const tracked = normalizeTrackedKey(rawChar);
      const delta =
        lastValidTimeMs !== null ? timestamp - lastValidTimeMs : null;
      const validDelta =
        delta !== null && delta > 0 && delta <= MAX_RECORDABLE_LATENCY_MS
          ? delta
          : null;

      if (tracked !== null) {
        const acc = letterStats[tracked] ?? createEmptyAccumulator();
        acc.hits += 1;
        if (validDelta !== null) {
          acc.totalLatencyMs += validDelta;
          acc.latencyCount += 1;
        }
        letterStats[tracked] = acc;
      } else if (rawChar === " ") {
        spaceStats.hits += 1;
        if (validDelta !== null) {
          spaceStats.totalLatencyMs += validDelta;
          spaceStats.latencyCount += 1;
        }
      }

      if (bigram !== null) {
        const pAcc = patternStats[bigram] ?? createEmptyAccumulator();
        pAcc.hits += 1;
        if (
          validDelta !== null &&
          lastValidWordIndex === data.wordIndex &&
          lastValidCharIndex === data.charIndex - 1
        ) {
          pAcc.totalLatencyMs += validDelta;
          pAcc.latencyCount += 1;
        }
        patternStats[bigram] = pAcc;
      }

      const wInst = getWordInstance(data.wordIndex, targetWord);
      if (wInst !== null) {
        wInst.correctChars += 1;
        if (validDelta !== null) {
          wInst.totalLatencyMs += validDelta;
          wInst.latencyCount += 1;
        }
      }

      lastValidTimeMs = timestamp;
      lastValidWordIndex = data.wordIndex;
      lastValidCharIndex = data.charIndex;
    } else if (expected !== undefined) {
      const trackedExpected = normalizeTrackedKey(expected);
      if (trackedExpected !== null) {
        const acc = letterStats[trackedExpected] ?? createEmptyAccumulator();
        acc.misses += 1;
        letterStats[trackedExpected] = acc;
      } else if (expected === " ") {
        spaceStats.misses += 1;
      }

      if (bigram !== null) {
        const pAcc = patternStats[bigram] ?? createEmptyAccumulator();
        pAcc.misses += 1;
        patternStats[bigram] = pAcc;
      }

      const wInst = getWordInstance(data.wordIndex, targetWord);
      if (wInst !== null) {
        wInst.misses += 1;
      }
    }
  }

  for (const inst of wordInstances.values()) {
    if (inst.correctChars === 0 && inst.misses === 0) continue;
    const acc = wordStats[inst.word] ?? createEmptyAccumulator();
    if (inst.misses > 0) {
      acc.misses += 1;
    } else {
      acc.hits += 1;
    }
    acc.totalLatencyMs += inst.totalLatencyMs;
    acc.latencyCount += inst.latencyCount;
    wordStats[inst.word] = acc;
  }

  return { letterStats, spaceStats, patternStats, wordStats };
}

function computeSequenceAnalytics(
  statsMap: Record<string, RawKeyAccumulator> | undefined,
  slowZThreshold: number,
  maxExpanded = 15,
): {
  slowest: SequenceMetrics[];
  statisticallySlow: SequenceMetrics[];
  mostMissed: SequenceMetrics[];
  allMissed: SequenceMetrics[];
  distribution: LatencyDistribution | null;
} {
  if (statsMap === undefined) {
    return {
      slowest: [],
      statisticallySlow: [],
      mostMissed: [],
      allMissed: [],
      distribution: null,
    };
  }

  const items: SequenceMetrics[] = Object.entries(statsMap).map(
    ([text, raw]) => {
      const avgLatencyMs =
        raw.latencyCount > 0 ? raw.totalLatencyMs / raw.latencyCount : null;
      return {
        text,
        hits: raw.hits,
        misses: raw.misses,
        totalLatencyMs: raw.totalLatencyMs,
        latencyCount: raw.latencyCount,
        avgLatencyMs,
        wpm: latencyToWpm(avgLatencyMs),
        accuracy: computeAccuracy(raw.hits, raw.misses),
        zScore: null,
      };
    },
  );

  const allSampled = items.filter(
    (m) => m.avgLatencyMs !== null && m.latencyCount > 0,
  );
  // Prefer repeated samples (>= 2) when enough data exists so a single random pause doesn't dominate
  const repeatedSampled = allSampled.filter((m) => m.latencyCount >= 2);
  const sampled = repeatedSampled.length >= 6 ? repeatedSampled : allSampled;

  let distribution: LatencyDistribution | null = null;
  if (sampled.length >= 2) {
    const latencies = sampled.map((m) => m.avgLatencyMs ?? 0);
    const meanMs = latencies.reduce((sum, v) => sum + v, 0) / latencies.length;
    const variance =
      latencies.reduce((sum, v) => sum + (v - meanMs) ** 2, 0) /
      latencies.length;
    const stdDevMs = Math.sqrt(variance);
    const thresholdMs = meanMs + slowZThreshold * stdDevMs;
    distribution = { meanMs, stdDevMs, thresholdMs };

    for (const item of sampled) {
      item.zScore =
        stdDevMs > 0 ? ((item.avgLatencyMs ?? meanMs) - meanMs) / stdDevMs : 0;
    }
  }

  const sortedBySlowest = [...sampled].sort(
    (a, b) => (b.avgLatencyMs ?? 0) - (a.avgLatencyMs ?? 0),
  );
  const slowest = sortedBySlowest.slice(0, 3);

  const outlierSlow =
    distribution !== null && distribution.stdDevMs > 0
      ? sortedBySlowest
          .filter((m) => (m.zScore ?? 0) >= slowZThreshold)
          .slice(0, maxExpanded)
      : [];
  const statisticallySlow =
    outlierSlow.length > slowest.length ? outlierSlow : slowest;

  const allMissed = items
    .filter((m) => m.misses > 0)
    .sort((a, b) => {
      if (b.misses !== a.misses) return b.misses - a.misses;
      return (a.accuracy ?? 100) - (b.accuracy ?? 100);
    })
    .slice(0, maxExpanded);
  const mostMissed = allMissed.slice(0, 3);

  return {
    slowest,
    statisticallySlow,
    mostMissed,
    allMissed,
    distribution,
  };
}

/**
 * Computes full per-letter, per-hand (touch-typing for the chosen layout),
 * hand balance ratio, thumb spacebar, weakest keys, patterns, and words metrics.
 */
export function computeAnalytics(
  letterStats: Record<string, RawKeyAccumulator>,
  spaceStats: RawKeyAccumulator,
  layoutId: Mt2LayoutId = "qwerty",
  patternStats?: Record<string, RawKeyAccumulator>,
  wordStats?: Record<string, RawKeyAccumulator>,
): ComputedAnalytics {
  const layout = getMt2Layout(layoutId);
  const leftSet = new Set(layout.leftKeys);

  const letters: Record<string, LetterMetrics> = {};

  let leftHits = 0;
  let leftMisses = 0;
  let leftLatencyTotal = 0;
  let leftLatencyCount = 0;

  let rightHits = 0;
  let rightMisses = 0;
  let rightLatencyTotal = 0;
  let rightLatencyCount = 0;

  for (const key of ALL_TRACKED_KEYS) {
    const raw = letterStats[key] ?? createEmptyAccumulator();
    const hand: "left" | "right" = leftSet.has(key) ? "left" : "right";
    const avgLatencyMs =
      raw.latencyCount > 0 ? raw.totalLatencyMs / raw.latencyCount : null;
    const wpm = latencyToWpm(avgLatencyMs);
    const accuracy = computeAccuracy(raw.hits, raw.misses);

    letters[key] = {
      key,
      hand,
      hits: raw.hits,
      misses: raw.misses,
      totalLatencyMs: raw.totalLatencyMs,
      latencyCount: raw.latencyCount,
      avgLatencyMs,
      wpm,
      accuracy,
      zScore: null,
    };

    if (hand === "left") {
      leftHits += raw.hits;
      leftMisses += raw.misses;
      leftLatencyTotal += raw.totalLatencyMs;
      leftLatencyCount += raw.latencyCount;
    } else {
      rightHits += raw.hits;
      rightMisses += raw.misses;
      rightLatencyTotal += raw.totalLatencyMs;
      rightLatencyCount += raw.latencyCount;
    }
  }

  const leftAvgLatency =
    leftLatencyCount > 0 ? leftLatencyTotal / leftLatencyCount : null;
  const rightAvgLatency =
    rightLatencyCount > 0 ? rightLatencyTotal / rightLatencyCount : null;

  const leftHand: HandMetrics = {
    side: "left",
    hits: leftHits,
    misses: leftMisses,
    totalLatencyMs: leftLatencyTotal,
    latencyCount: leftLatencyCount,
    avgLatencyMs: leftAvgLatency,
    wpm: latencyToWpm(leftAvgLatency),
    accuracy: computeAccuracy(leftHits, leftMisses),
  };

  const rightHand: HandMetrics = {
    side: "right",
    hits: rightHits,
    misses: rightMisses,
    totalLatencyMs: rightLatencyTotal,
    latencyCount: rightLatencyCount,
    avgLatencyMs: rightAvgLatency,
    wpm: latencyToWpm(rightAvgLatency),
    accuracy: computeAccuracy(rightHits, rightMisses),
  };

  const spaceAvgLatency =
    spaceStats.latencyCount > 0
      ? spaceStats.totalLatencyMs / spaceStats.latencyCount
      : null;

  const space: SpaceMetrics = {
    key: " ",
    hand: "thumb",
    hits: spaceStats.hits,
    misses: spaceStats.misses,
    totalLatencyMs: spaceStats.totalLatencyMs,
    latencyCount: spaceStats.latencyCount,
    avgLatencyMs: spaceAvgLatency,
    wpm: latencyToWpm(spaceAvgLatency),
    accuracy: computeAccuracy(spaceStats.hits, spaceStats.misses),
  };

  let leftSharePct = 50;
  let rightSharePct = 50;
  let fasterHand: "left" | "right" | "balanced" = "balanced";
  let speedDiffWpm = 0;

  if (leftHand.wpm !== null && rightHand.wpm !== null) {
    const totalSpeed = leftHand.wpm + rightHand.wpm;
    if (totalSpeed > 0) {
      leftSharePct = Math.round((leftHand.wpm / totalSpeed) * 100);
      rightSharePct = 100 - leftSharePct;
    }
    speedDiffWpm = Math.abs(leftHand.wpm - rightHand.wpm);
    if (speedDiffWpm >= 1.5) {
      fasterHand = leftHand.wpm > rightHand.wpm ? "left" : "right";
    }
  } else if (leftHand.wpm !== null) {
    leftSharePct = 100;
    rightSharePct = 0;
    fasterHand = "left";
    speedDiffWpm = leftHand.wpm;
  } else if (rightHand.wpm !== null) {
    leftSharePct = 0;
    rightSharePct = 100;
    fasterHand = "right";
    speedDiffWpm = rightHand.wpm;
  }

  let moreErrorProneHand: "left" | "right" | "balanced" = "balanced";
  let accuracyDiffPct = 0;
  if (leftHand.accuracy !== null && rightHand.accuracy !== null) {
    accuracyDiffPct = Math.abs(leftHand.accuracy - rightHand.accuracy);
    if (accuracyDiffPct >= 0.5) {
      moreErrorProneHand =
        leftHand.accuracy < rightHand.accuracy ? "left" : "right";
    }
  }

  const handBalance: HandBalance = {
    leftSharePct,
    rightSharePct,
    fasterHand,
    speedDiffWpm,
    moreErrorProneHand,
    accuracyDiffPct,
  };

  const allLetterValues = Object.values(letters);

  const sampledLetters = allLetterValues.filter(
    (m) => m.avgLatencyMs !== null && m.latencyCount > 0,
  );

  // Distribution statistics across sampled per-letter mean latencies
  let latencyDistribution: ComputedAnalytics["latencyDistribution"] = null;
  const SLOW_Z_THRESHOLD = 0.75;

  if (sampledLetters.length >= 2) {
    const latencies = sampledLetters.map((m) => m.avgLatencyMs ?? 0);
    const meanMs = latencies.reduce((sum, v) => sum + v, 0) / latencies.length;
    const variance =
      latencies.reduce((sum, v) => sum + (v - meanMs) ** 2, 0) /
      latencies.length;
    const stdDevMs = Math.sqrt(variance);
    const thresholdMs = meanMs + SLOW_Z_THRESHOLD * stdDevMs;
    latencyDistribution = { meanMs, stdDevMs, thresholdMs };

    for (const item of sampledLetters) {
      item.zScore =
        stdDevMs > 0 ? ((item.avgLatencyMs ?? meanMs) - meanMs) / stdDevMs : 0;
    }
  }

  const sortedBySlowest = [...sampledLetters].sort(
    (a, b) => (b.avgLatencyMs ?? 0) - (a.avgLatencyMs ?? 0),
  );

  const slowestKeys = sortedBySlowest.slice(0, 3);

  // Keys statistically slower than the rest of the distribution (>= mean + 0.75σ)
  const outlierSlowKeys =
    latencyDistribution !== null && latencyDistribution.stdDevMs > 0
      ? sortedBySlowest.filter((m) => (m.zScore ?? 0) >= SLOW_Z_THRESHOLD)
      : [];

  // Ensure statisticallySlowKeys contains all distribution outliers (and at least top 3 if fewer than 3 outliers)
  const statisticallySlowKeys =
    outlierSlowKeys.length > slowestKeys.length ? outlierSlowKeys : slowestKeys;

  const allMissedKeys = allLetterValues
    .filter((m) => m.misses > 0)
    .sort((a, b) => {
      if (b.misses !== a.misses) return b.misses - a.misses;
      return (a.accuracy ?? 100) - (b.accuracy ?? 100);
    });

  const mostMissedKeys = allMissedKeys.slice(0, 3);

  const totalLetterLatency = leftLatencyTotal + rightLatencyTotal;
  const totalLetterCount = leftLatencyCount + rightLatencyCount;
  const overallAvgLatencyMs =
    totalLetterCount > 0 ? totalLetterLatency / totalLetterCount : null;

  const patternAnalytics = computeSequenceAnalytics(
    patternStats,
    SLOW_Z_THRESHOLD,
  );
  const wordAnalytics = computeSequenceAnalytics(wordStats, SLOW_Z_THRESHOLD);

  return {
    layoutId,
    letters,
    space,
    leftHand,
    rightHand,
    handBalance,
    slowestKeys,
    statisticallySlowKeys,
    mostMissedKeys,
    allMissedKeys,
    latencyDistribution,
    slowestPatterns: patternAnalytics.slowest,
    statisticallySlowPatterns: patternAnalytics.statisticallySlow,
    mostMissedPatterns: patternAnalytics.mostMissed,
    allMissedPatterns: patternAnalytics.allMissed,
    patternLatencyDistribution: patternAnalytics.distribution,
    slowestWords: wordAnalytics.slowest,
    statisticallySlowWords: wordAnalytics.statisticallySlow,
    mostMissedWords: wordAnalytics.mostMissed,
    allMissedWords: wordAnalytics.allMissed,
    wordLatencyDistribution: wordAnalytics.distribution,
    overallAvgLatencyMs,
    overallLetterWpm: latencyToWpm(overallAvgLatencyMs),
  };
}

export const PB_TIME_BUCKETS = ["15", "30", "60", "120"] as const;
export const PB_WORDS_BUCKETS = ["10", "25", "50", "100"] as const;

export function computePersonalBests(
  sessions: readonly Mt2SessionRecord[],
  keyboardId?: string,
): {
  time: Record<string, PersonalBestEntry | null>;
  words: Record<string, PersonalBestEntry | null>;
} {
  const filtered =
    keyboardId !== undefined && keyboardId !== "all"
      ? sessions.filter((s) => s.keyboardId === keyboardId)
      : sessions;

  const time: Record<string, PersonalBestEntry | null> = {};
  for (const bucket of PB_TIME_BUCKETS) time[bucket] = null;

  const words: Record<string, PersonalBestEntry | null> = {};
  for (const bucket of PB_WORDS_BUCKETS) words[bucket] = null;

  for (const s of filtered) {
    if (s.mode === "time" && s.mode2 in time) {
      const existing = time[s.mode2];
      if (existing === null || existing === undefined || s.wpm > existing.wpm) {
        time[s.mode2] = {
          mode: "time",
          mode2: s.mode2,
          wpm: s.wpm,
          rawWpm: s.rawWpm,
          acc: s.acc,
          consistency: s.consistency,
          timestamp: s.timestamp,
          keyboardId: s.keyboardId,
          keyboardName: s.keyboardName,
          layout: s.layout,
        };
      }
    } else if (s.mode === "words" && s.mode2 in words) {
      const existing = words[s.mode2];
      if (existing === null || existing === undefined || s.wpm > existing.wpm) {
        words[s.mode2] = {
          mode: "words",
          mode2: s.mode2,
          wpm: s.wpm,
          rawWpm: s.rawWpm,
          acc: s.acc,
          consistency: s.consistency,
          timestamp: s.timestamp,
          keyboardId: s.keyboardId,
          keyboardName: s.keyboardName,
          layout: s.layout,
        };
      }
    }
  }

  return { time, words };
}

export function computeKeyboardSummaries(
  keyboards: readonly KeyboardSetup[],
  sessions: readonly Mt2SessionRecord[],
): KeyboardSummaryStats[] {
  return keyboards.map((kb) => {
    const kbSessions = sessions.filter((s) => s.keyboardId === kb.id);
    const count = kbSessions.length;
    if (count === 0) {
      return {
        keyboard: kb,
        testsCompleted: 0,
        totalTimeSec: 0,
        avgWpm: 0,
        bestWpm: 0,
        avgAcc: 0,
        avgConsistency: 0,
        leftWpm: null,
        rightWpm: null,
        leftSharePct: 50,
        rightSharePct: 50,
        lastUsed: null,
      };
    }

    let wpmSum = 0;
    let bestWpm = 0;
    let accSum = 0;
    let consSum = 0;
    let timeSum = 0;
    let lastUsed = 0;

    for (const s of kbSessions) {
      wpmSum += s.wpm;
      if (s.wpm > bestWpm) bestWpm = s.wpm;
      accSum += s.acc;
      consSum += s.consistency;
      timeSum += s.testDuration;
      if (s.timestamp > lastUsed) lastUsed = s.timestamp;
    }

    const agg = aggregateSessionKeyStats(kbSessions);
    const analytics = computeAnalytics(
      agg.letterStats,
      agg.spaceStats,
      kb.defaultLayout,
    );

    return {
      keyboard: kb,
      testsCompleted: count,
      totalTimeSec: timeSum,
      avgWpm: Math.round(wpmSum / count),
      bestWpm: Math.round(bestWpm),
      avgAcc: Math.round((accSum / count) * 10) / 10,
      avgConsistency: Math.round(consSum / count),
      leftWpm:
        analytics.leftHand.wpm !== null
          ? Math.round(analytics.leftHand.wpm)
          : null,
      rightWpm:
        analytics.rightHand.wpm !== null
          ? Math.round(analytics.rightHand.wpm)
          : null,
      leftSharePct: analytics.handBalance.leftSharePct,
      rightSharePct: analytics.handBalance.rightSharePct,
      lastUsed,
    };
  });
}
