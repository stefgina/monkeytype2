export type HandSide = "left" | "right" | "thumb";
export type HeatmapMetric = "speed" | "accuracy";
export type StatsScope = "session" | "keyboard" | "lifetime";

export type Mt2LayoutId =
  | "qwerty"
  | "colemak"
  | "colemak_dh"
  | "dvorak"
  | "workman"
  | "azerty"
  | "qwertz";

export type KeyboardFormFactor =
  | "staggered"
  | "split_columnar"
  | "split_staggered"
  | "ortholinear"
  | "alice";

export type KeyboardSetup = {
  id: string;
  name: string;
  brand: string;
  formFactor: KeyboardFormFactor;
  switchId: string;
  switchName: string;
  switchColor: string;
  defaultLayout: Mt2LayoutId;
  notes?: string;
  createdAt: number;
  updatedAt?: number;
};

export type RawKeyAccumulator = {
  hits: number;
  misses: number;
  totalLatencyMs: number;
  latencyCount: number;
};

export type LetterMetrics = {
  key: string;
  hand: "left" | "right";
  hits: number;
  misses: number;
  totalLatencyMs: number;
  latencyCount: number;
  avgLatencyMs: number | null;
  wpm: number | null;
  accuracy: number | null;
  /** Standard deviations above (+) or below (-) the letter-latency distribution mean */
  zScore: number | null;
};

export type SpaceMetrics = {
  key: " ";
  hand: "thumb";
  hits: number;
  misses: number;
  totalLatencyMs: number;
  latencyCount: number;
  avgLatencyMs: number | null;
  wpm: number | null;
  accuracy: number | null;
};

export type HandMetrics = {
  side: "left" | "right";
  hits: number;
  misses: number;
  totalLatencyMs: number;
  latencyCount: number;
  avgLatencyMs: number | null;
  wpm: number | null;
  accuracy: number | null;
};

export type HandBalance = {
  leftSharePct: number;
  rightSharePct: number;
  fasterHand: "left" | "right" | "balanced";
  speedDiffWpm: number;
  moreErrorProneHand: "left" | "right" | "balanced";
  accuracyDiffPct: number;
};

export type LatencyDistribution = {
  meanMs: number;
  stdDevMs: number;
  thresholdMs: number;
};

export type SequenceMetrics = {
  text: string;
  hits: number;
  misses: number;
  totalLatencyMs: number;
  latencyCount: number;
  avgLatencyMs: number | null;
  wpm: number | null;
  accuracy: number | null;
  zScore: number | null;
};

export type ComputedAnalytics = {
  layoutId: Mt2LayoutId;
  letters: Record<string, LetterMetrics>;
  space: SpaceMetrics;
  leftHand: HandMetrics;
  rightHand: HandMetrics;
  handBalance: HandBalance;
  slowestKeys: LetterMetrics[];
  /** All keys statistically slower than the distribution (>= mean + 0.75 * stdDev) */
  statisticallySlowKeys: LetterMetrics[];
  mostMissedKeys: LetterMetrics[];
  /** All keys with >= 1 miss, sorted by misses descending */
  allMissedKeys: LetterMetrics[];
  latencyDistribution: LatencyDistribution | null;
  slowestPatterns: SequenceMetrics[];
  statisticallySlowPatterns: SequenceMetrics[];
  mostMissedPatterns: SequenceMetrics[];
  allMissedPatterns: SequenceMetrics[];
  patternLatencyDistribution: LatencyDistribution | null;
  slowestWords: SequenceMetrics[];
  statisticallySlowWords: SequenceMetrics[];
  mostMissedWords: SequenceMetrics[];
  allMissedWords: SequenceMetrics[];
  wordLatencyDistribution: LatencyDistribution | null;
  overallAvgLatencyMs: number | null;
  overallLetterWpm: number | null;
};

export type Mt2SessionRecord = {
  id: string;
  timestamp: number;
  keyboardId: string;
  keyboardName: string;
  layout: Mt2LayoutId;
  mode: string;
  mode2: string;
  language: string;
  punctuation: boolean;
  numbers: boolean;
  wpm: number;
  rawWpm: number;
  acc: number;
  consistency: number;
  testDuration: number;
  charStats: [number, number, number, number];
  leftWpm: number | null;
  rightWpm: number | null;
  leftAcc: number | null;
  rightAcc: number | null;
  leftSharePct: number;
  rightSharePct: number;
  letterStats: Record<string, RawKeyAccumulator>;
  spaceStats: RawKeyAccumulator;
  patternStats?: Record<string, RawKeyAccumulator>;
  wordStats?: Record<string, RawKeyAccumulator>;
  updatedAt?: number;
};

export type PersonalBestEntry = {
  mode: "time" | "words";
  mode2: string;
  wpm: number;
  rawWpm: number;
  acc: number;
  consistency: number;
  timestamp: number;
  keyboardId: string;
  keyboardName: string;
  layout: Mt2LayoutId;
};

export type KeyboardSummaryStats = {
  keyboard: KeyboardSetup;
  testsCompleted: number;
  totalTimeSec: number;
  avgWpm: number;
  bestWpm: number;
  avgAcc: number;
  avgConsistency: number;
  leftWpm: number | null;
  rightWpm: number | null;
  leftSharePct: number;
  rightSharePct: number;
  lastUsed: number | null;
};

export type Mt2AccountData = {
  version: 1;
  username: string;
  bio: string;
  activeKeyboardId: string;
  activeLayout: Mt2LayoutId;
  keyboards: KeyboardSetup[];
  sessions: Mt2SessionRecord[];
  deletedKeyboardIds?: string[];
  deletedSessionIds?: string[];
};
