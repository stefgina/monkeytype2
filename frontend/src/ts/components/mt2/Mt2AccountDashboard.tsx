import type { Language } from "@monkeytype/schemas/languages";
import type { Mode } from "@monkeytype/schemas/shared";

import { format } from "date-fns/format";
import {
  createMemo,
  createSignal,
  For,
  JSXElement,
  onCleanup,
  onMount,
  Show,
} from "solid-js";

import type { NormalizedLocalResult } from "../../collections/results";
import type { KeyboardSetup, Mt2SessionRecord } from "../../mt2/types";

import { getConfig } from "../../config/store";
import {
  aggregateSessionKeyStats,
  computeAnalytics,
  computeKeyboardSummaries,
  computePersonalBests,
  PB_TIME_BUCKETS,
  PB_WORDS_BUCKETS,
} from "../../mt2/analytics";
import { syncStatus, syncUser } from "../../mt2/cloud-sync";
import { getFormFactorInfo } from "../../mt2/keyboard-db";
import { reconcileAllLeaderboardEntries } from "../../mt2/leaderboard";
import { openKeyboardSetupModal } from "../../mt2/modal-state";
import { markStatsDiscovered } from "../../mt2/stats-discovery";
import {
  deleteSession,
  exportMt2Json,
  getActiveKeyboard,
  mt2Account,
  reassignSessionKeyboard,
  reassignSessionsKeyboard,
  resetMt2Data,
} from "../../mt2/store";
import { navigate } from "../../router/navigate";
import { showModal } from "../../states/modals";
import { showNoticeNotification } from "../../states/notifications";
import { cn } from "../../utils/cn";
import { secondsToString } from "../../utils/date-and-time";
import { formatPercentage, formatTypingSpeed } from "../../utils/format";
import { get as getTypingSpeedUnit } from "../../utils/typing-speed-units";
import { Button } from "../common/Button";
import { Fa } from "../common/Fa";
import { HistogramChart } from "../pages/account/HistogramChart";
import {
  HistoryChart,
  type HistoryKeyboardSeries,
} from "../pages/account/HistoryChart";
import { KeyboardHeatmap } from "./KeyboardHeatmap";
import { KeyPerformanceChart } from "./KeyPerformanceChart";
import { WeakestKeysCard } from "./WeakestKeysCard";

/** Maximally distinct high-contrast colors for up to 8 keyboards on dark themes */
const KEYBOARD_SERIES_PALETTE = [
  "#e2b714", // gold (Monkeytype yellow)
  "#38bdf8", // sky cyan
  "#c084fc", // vivid purple
  "#34d399", // emerald green
  "#fb7185", // coral rose
  "#fb923c", // bright orange
  "#60a5fa", // cobalt blue
  "#f472b6", // hot pink
] as const;

function toNormalizedResult(
  session: Mt2SessionRecord,
): NormalizedLocalResult<Mode> {
  const day = new Date(session.timestamp);
  day.setUTCHours(0, 0, 0, 0);
  const mode = (
    ["time", "words", "quote", "zen", "custom"].includes(session.mode)
      ? session.mode
      : "time"
  ) as Mode;

  return {
    _id: session.id,
    name: session.keyboardName,
    wpm: session.wpm,
    rawWpm: session.rawWpm,
    charStats: session.charStats,
    acc: session.acc,
    mode,
    mode2: session.mode2,
    quoteLength: -1,
    timestamp: session.timestamp,
    restartCount: 0,
    incompleteTestSeconds: 0,
    testDuration: session.testDuration,
    afkDuration: 0,
    tags: [],
    consistency: session.consistency,
    keyConsistency: session.consistency,
    chartData: "toolong",
    uid: "local",
    keySpacingStats: { average: 0, sd: 0 },
    keyDurationStats: { average: 0, sd: 0 },
    isPb: false,
    bailedOut: false,
    blindMode: false,
    lazyMode: false,
    difficulty: "normal",
    funbox: [],
    language: (session.language || "english") as Language,
    numbers: session.numbers,
    punctuation: session.punctuation,
    words: Math.round((session.charStats[0] ?? 0) / 5),
    timeTyping: session.testDuration,
    dayTimestamp: day.getTime(),
  };
}

function avgOf(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function maxOf(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Math.max(...nums);
}

export function Mt2AccountDashboard(): JSXElement {
  const [selectedKeyboardFilter, setSelectedKeyboardFilter] =
    createSignal<string>("all");
  const [modeFilter, setModeFilter] = createSignal<string>("all");
  const [selectedKey, setSelectedKey] = createSignal<string | null>(null);
  const [confirmReset, setConfirmReset] = createSignal(false);
  const [historyLimit, setHistoryLimit] = createSignal(15);
  const [selectedSessionIds, setSelectedSessionIds] = createSignal<string[]>(
    [],
  );
  const [batchKeyboardId, setBatchKeyboardId] = createSignal<string>("");

  const resolvedBatchKeyboardId = () => {
    const current = batchKeyboardId();
    if (
      current.length > 0 &&
      mt2Account.keyboards.some((k) => k.id === current)
    ) {
      return current;
    }
    return mt2Account.keyboards[0]?.id ?? "";
  };

  const toggleSessionSelected = (id: string): void => {
    setSelectedSessionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const beginAtZero = createMemo(() => getConfig.startGraphsAtZero);
  const typingSpeedUnit = createMemo(() =>
    getTypingSpeedUnit(getConfig.typingSpeedUnit),
  );

  // Mark stats discovered permanently once visited + keyboard-friendly board filter cycling with [ and ]
  onMount(() => {
    markStatsDiscovered();
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (e.key === "[" || e.key === "]") {
        const options = ["all", ...mt2Account.keyboards.map((k) => k.id)];
        const currentIdx = options.indexOf(selectedKeyboardFilter());
        const step = e.key === "]" ? 1 : -1;
        const nextIdx = (currentIdx + step + options.length) % options.length;
        setSelectedKeyboardFilter(options[nextIdx] ?? "all");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    onCleanup(() => window.removeEventListener("keydown", onKeyDown));
  });

  const keyboardSummaries = createMemo(() =>
    computeKeyboardSummaries(mt2Account.keyboards, mt2Account.sessions),
  );

  const filteredSessions = createMemo(() => {
    const kbFilter = selectedKeyboardFilter();
    const mFilter = modeFilter();
    return mt2Account.sessions.filter((s) => {
      if (kbFilter !== "all" && s.keyboardId !== kbFilter) return false;
      if (mFilter !== "all" && s.mode !== mFilter) return false;
      return true;
    });
  });

  const keyboardColorMap = createMemo(() => {
    const map = new Map<string, string>();
    mt2Account.keyboards.forEach((kb, idx) => {
      map.set(
        kb.id,
        KEYBOARD_SERIES_PALETTE[idx % KEYBOARD_SERIES_PALETTE.length] ??
          "#e2b714",
      );
    });
    return map;
  });

  const getKeyboardChartColor = (keyboardId: string): string =>
    keyboardColorMap().get(keyboardId) ?? "#e2b714";

  /** Normalized results for Monkeytype's native HistoryChart & HistogramChart (descending by timestamp) */
  const normalizedResults = createMemo(() =>
    filteredSessions().map(toNormalizedResult),
  );

  /** Per-keyboard colored scatter points & rolling-10 curves when viewing "all keyboards" */
  const historyKeyboardSeries = createMemo<HistoryKeyboardSeries | undefined>(
    () => {
      if (selectedKeyboardFilter() !== "all") return undefined;
      const sessions = filteredSessions();
      if (sessions.length === 0) return undefined;

      const unit = typingSpeedUnit();
      const colors = keyboardColorMap();
      const pointColors: string[] = [];
      const pointLabels: string[] = [];

      // Collect indices per keyboard present in current filtered sessions
      const indicesByKb = new Map<string, number[]>();
      const kbNames = new Map<string, string>();

      for (let i = 0; i < sessions.length; i += 1) {
        const s = sessions[i];
        if (s === undefined) continue;
        const color = colors.get(s.keyboardId) ?? "#e2b714";
        pointColors.push(color);
        pointLabels.push(s.keyboardName);
        kbNames.set(s.keyboardId, s.keyboardName);
        const list = indicesByKb.get(s.keyboardId);
        if (list !== undefined) {
          list.push(i);
        } else {
          indicesByKb.set(s.keyboardId, [i]);
        }
      }

      // Compute rolling-10 average curve per keyboard (sessions are newest-first, matching HistoryChart)
      const perKeyboardCurves: HistoryKeyboardSeries["perKeyboardCurves"] = [];
      for (const [kbId, idxs] of indicesByKb.entries()) {
        const data: (number | null)[] = new Array<number | null>(
          sessions.length,
        ).fill(null);
        // Rolling 10 over this keyboard's own chronological history (idxs is newest-first)
        const kbWpms = idxs.map((idx) => unit.fromWpm(sessions[idx]?.wpm ?? 0));
        for (let k = 0; k < idxs.length; k += 1) {
          const slice = kbWpms.slice(k, Math.min(k + 10, kbWpms.length));
          const avg =
            slice.reduce((sum, v) => sum + v, 0) / Math.max(1, slice.length);
          const targetIdx = idxs[k];
          if (targetIdx !== undefined) {
            data[targetIdx] = avg;
          }
        }
        perKeyboardCurves.push({
          id: kbId,
          name: kbNames.get(kbId) ?? kbId,
          color: colors.get(kbId) ?? "#e2b714",
          data,
        });
      }

      return {
        pointColors,
        pointLabels,
        perKeyboardCurves,
      };
    },
  );

  const personalBests = createMemo(() =>
    computePersonalBests(mt2Account.sessions, selectedKeyboardFilter()),
  );

  /** Full Monkeytype TestStats breakdown (all tests + last 10 tests) */
  const detailedStats = createMemo(() => {
    const list = filteredSessions();
    const last10 = list.slice(0, 10);
    const words = list.reduce(
      (sum, s) => sum + Math.round((s.charStats[0] ?? 0) / 5),
      0,
    );
    const timeTyping = list.reduce((sum, s) => sum + s.testDuration, 0);

    return {
      completed: list.length,
      words,
      timeTyping,
      maxWpm: maxOf(list.map((s) => s.wpm)),
      avgWpm: avgOf(list.map((s) => s.wpm)),
      last10Wpm: avgOf(last10.map((s) => s.wpm)),
      maxRaw: maxOf(list.map((s) => s.rawWpm)),
      avgRaw: avgOf(list.map((s) => s.rawWpm)),
      last10Raw: avgOf(last10.map((s) => s.rawWpm)),
      maxAcc: maxOf(list.map((s) => s.acc)),
      avgAcc: avgOf(list.map((s) => s.acc)),
      last10Acc: avgOf(last10.map((s) => s.acc)),
      maxConsistency: maxOf(list.map((s) => s.consistency)),
      avgConsistency: avgOf(list.map((s) => s.consistency)),
      last10Consistency: avgOf(last10.map((s) => s.consistency)),
    };
  });

  const heatmapKeyboard = createMemo<KeyboardSetup>(() => {
    const kbFilter = selectedKeyboardFilter();
    if (kbFilter !== "all") {
      const found = mt2Account.keyboards.find((k) => k.id === kbFilter);
      if (found) return found;
    }
    return getActiveKeyboard();
  });

  const analytics = createMemo(() => {
    const agg = aggregateSessionKeyStats(filteredSessions());
    return computeAnalytics(
      agg.letterStats,
      agg.spaceStats,
      heatmapKeyboard().defaultLayout,
      agg.patternStats,
      agg.wordStats,
    );
  });

  return (
    <div class="flex flex-col gap-8">
      {/* Top Overview (local browser stats header) */}
      <div class="grid gap-6 rounded-(--roundness) bg-sub-alt px-6 py-5 lg:grid-cols-[auto_1fr] lg:items-center">
        <div class="flex items-center gap-4 lg:border-r lg:border-bg lg:pr-8">
          <div class="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-bg text-2xl text-[#a855f7]">
            <Fa icon="fa-chart-bar" />
          </div>
          <div class="flex min-w-0 flex-col gap-0.5">
            <span class="text-2xl text-text">stats</span>
            <Show
              when={syncUser()}
              fallback={
                <Button
                  variant="text"
                  class="justify-start gap-1.5 p-0 text-xs"
                  fa={{ icon: "fa-user", variant: "regular", fixedWidth: true }}
                  text="sign in to sync across machines"
                  onClick={() => showModal("Mt2Sync")}
                />
              }
            >
              {(u) => (
                <Button
                  variant="text"
                  class="justify-start gap-1.5 p-0 text-xs"
                  fa={{ icon: "fa-user", fixedWidth: true }}
                  text={
                    syncStatus() === "syncing"
                      ? "syncing..."
                      : `synced · ${u().email ?? u().displayName ?? "account"}`
                  }
                  onClick={() => showModal("Mt2Sync")}
                />
              )}
            </Show>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
          <div>
            <div class="text-xs text-sub">tests completed</div>
            <div class="text-2xl text-text lg:text-3xl">
              {detailedStats().completed}
            </div>
          </div>
          <div>
            <div class="text-xs text-sub">time typing</div>
            <div class="text-2xl text-text lg:text-3xl">
              {secondsToString(
                Math.round(detailedStats().timeTyping),
                true,
                true,
              )}
            </div>
          </div>
          <div>
            <div class="text-xs text-sub">
              highest {getConfig.typingSpeedUnit}
            </div>
            <div class="text-2xl text-main lg:text-3xl">
              {detailedStats().completed > 0
                ? formatTypingSpeed(detailedStats().maxWpm)
                : "-"}
            </div>
          </div>
          <div>
            <div class="text-xs text-sub">
              average {getConfig.typingSpeedUnit}
            </div>
            <div class="text-2xl text-text lg:text-3xl">
              {detailedStats().completed > 0
                ? formatTypingSpeed(detailedStats().avgWpm)
                : "-"}
            </div>
          </div>
        </div>
      </div>

      {/* Keyboard Filter Strip + Mode Filter (native Monkeytype Button bar) */}
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1 rounded-(--roundness) bg-sub-alt px-2 py-1 text-xs">
          <Button
            variant="text"
            active={selectedKeyboardFilter() === "all"}
            class="px-2.5 py-1.5 text-xs"
            text="all keyboards"
            onClick={() => setSelectedKeyboardFilter("all")}
          />
          <For each={mt2Account.keyboards}>
            {(kb) => (
              <Button
                variant="text"
                active={selectedKeyboardFilter() === kb.id}
                class="flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
                onClick={() => setSelectedKeyboardFilter(kb.id)}
              >
                <span
                  class="inline-block h-2 w-2 rounded-full border border-bg/40"
                  style={{ "background-color": kb.switchColor }}
                ></span>
                <span>{kb.name}</span>
              </Button>
            )}
          </For>
          <Button
            variant="text"
            class="px-2 py-1.5 text-xs"
            fa={{ icon: "fa-plus" }}
            balloon={{ text: "Add keyboard", position: "up" }}
            onClick={() => openKeyboardSetupModal("add")}
          />
        </div>

        <div class="flex items-center gap-1 rounded-(--roundness) bg-sub-alt px-2 py-1 text-xs">
          <For each={["all", "time", "words", "quote"] as const}>
            {(m) => (
              <Button
                variant="text"
                active={modeFilter() === m}
                class="px-2.5 py-1.5 text-xs"
                text={m}
                onClick={() => setModeFilter(m)}
              />
            )}
          </For>
        </div>
      </div>

      {/* Personal Bests (exact Monkeytype 2-card PB bar with yellow text-main values) */}
      <div class="grid gap-6 lg:grid-cols-2">
        <div class="grid grid-cols-4 rounded-(--roundness) bg-sub-alt px-4 py-5 text-center">
          <For each={PB_TIME_BUCKETS}>
            {(sec) => {
              const entry = () => personalBests().time[sec];
              return (
                <div class="flex flex-col items-center gap-0.5 px-1">
                  <span class="text-xs text-sub">{sec} seconds</span>
                  <span
                    class={cn("text-3xl", entry() ? "text-main" : "text-sub")}
                  >
                    {(() => {
                      const e = entry();
                      return e !== undefined && e !== null
                        ? Math.round(e.wpm)
                        : "-";
                    })()}
                  </span>
                  <span class="text-sm text-text">
                    {(() => {
                      const e = entry();
                      return e !== undefined && e !== null
                        ? `${Math.round(e.acc)}%`
                        : "-";
                    })()}
                  </span>
                  <Show
                    when={selectedKeyboardFilter() === "all" ? entry() : null}
                  >
                    {(e) => (
                      <span class="max-w-full truncate text-[0.65rem] text-sub">
                        {e().keyboardName}
                      </span>
                    )}
                  </Show>
                </div>
              );
            }}
          </For>
        </div>

        <div class="grid grid-cols-4 rounded-(--roundness) bg-sub-alt px-4 py-5 text-center">
          <For each={PB_WORDS_BUCKETS}>
            {(count) => {
              const entry = () => personalBests().words[count];
              return (
                <div class="flex flex-col items-center gap-0.5 px-1">
                  <span class="text-xs text-sub">{count} words</span>
                  <span
                    class={cn("text-3xl", entry() ? "text-main" : "text-sub")}
                  >
                    {(() => {
                      const e = entry();
                      return e !== undefined && e !== null
                        ? Math.round(e.wpm)
                        : "-";
                    })()}
                  </span>
                  <span class="text-sm text-text">
                    {(() => {
                      const e = entry();
                      return e !== undefined && e !== null
                        ? `${Math.round(e.acc)}%`
                        : "-";
                    })()}
                  </span>
                  <Show
                    when={selectedKeyboardFilter() === "all" ? entry() : null}
                  >
                    {(e) => (
                      <span class="max-w-full truncate text-[0.65rem] text-sub">
                        {e().keyboardName}
                      </span>
                    )}
                  </Show>
                </div>
              );
            }}
          </For>
        </div>
      </div>

      {/* Keyboards Overview Table */}
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between text-xs text-sub">
          <span>keyboards ({mt2Account.keyboards.length})</span>
          <Button
            variant="text"
            class="p-0 text-xs"
            text="manage (alt+k)"
            onClick={() => openKeyboardSetupModal("list")}
          />
        </div>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left text-xs">
            <thead>
              <tr class="text-sub">
                <th class="px-3 py-2 font-normal">keyboard</th>
                <th class="px-3 py-2 font-normal">category</th>
                <th class="px-3 py-2 font-normal">switches</th>
                <th class="px-3 py-2 font-normal">layout</th>
                <th class="px-3 py-2 font-normal">tests</th>
                <th class="px-3 py-2 font-normal">best</th>
                <th class="px-3 py-2 font-normal">avg</th>
                <th class="px-3 py-2 font-normal">acc</th>
              </tr>
            </thead>
            <tbody>
              <For each={keyboardSummaries()}>
                {(item, idx) => {
                  const isSelected = () =>
                    selectedKeyboardFilter() === item.keyboard.id;

                  return (
                    <tr
                      onClick={() =>
                        setSelectedKeyboardFilter(
                          isSelected() ? "all" : item.keyboard.id,
                        )
                      }
                      class={cn(
                        "cursor-pointer transition-colors hover:bg-sub-alt",
                        idx() % 2 === 0 ? "bg-sub-alt/50" : "",
                        isSelected() && "bg-sub-alt",
                      )}
                    >
                      <td class="px-3 py-2.5">
                        <span class="inline-flex items-center gap-2">
                          <span
                            class="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              "background-color": getKeyboardChartColor(
                                item.keyboard.id,
                              ),
                            }}
                          ></span>
                          <span>
                            <span class="text-sub">
                              {item.keyboard.brand} →{" "}
                            </span>
                            <span
                              class={cn(
                                isSelected() ? "text-main" : "text-text",
                              )}
                            >
                              {item.keyboard.name}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td class="px-3 py-2.5 text-sub">
                        {getFormFactorInfo(item.keyboard.formFactor).shortLabel}
                      </td>
                      <td class="px-3 py-2.5">
                        <span class="inline-flex items-center gap-1.5 text-sub">
                          <span
                            class="h-2.5 w-2.5 shrink-0 rounded-full border border-bg/40"
                            style={{
                              "background-color": item.keyboard.switchColor,
                            }}
                          ></span>
                          <span>{item.keyboard.switchName}</span>
                        </span>
                      </td>
                      <td class="px-3 py-2.5 text-sub">
                        {item.keyboard.defaultLayout.replace("_", "-")}
                      </td>
                      <td class="px-3 py-2.5 text-sub">
                        {item.testsCompleted}
                      </td>
                      <td class="px-3 py-2.5 text-main">
                        {item.bestWpm || "-"}
                      </td>
                      <td class="px-3 py-2.5 text-text">
                        {item.avgWpm || "-"}
                      </td>
                      <td class="px-3 py-2.5 text-sub">
                        {item.testsCompleted > 0 ? `${item.avgAcc}%` : "-"}
                      </td>
                    </tr>
                  );
                }}
              </For>
            </tbody>
          </table>
        </div>
      </div>

      {/* Main Monkeytype Stats, Native Plots & monkeytype2 Extensions */}
      <Show
        when={filteredSessions().length > 0}
        fallback={
          <div class="flex flex-col items-center gap-3 py-12 text-center text-sub">
            <div class="text-sm">no tests recorded for this filter yet</div>
            <Button
              variant="text"
              active={true}
              class="text-sm"
              fa={{ icon: "fa-keyboard", fixedWidth: true }}
              text="start typing"
              onClick={() => void navigate({ to: "/" })}
            />
          </div>
        }
      >
        {/* 1. Native Monkeytype HistoryChart (scatter, rolling 10 & 100 avg, stepped PB, acc triangles, native toggles) */}
        <HistoryChart
          results={normalizedResults()}
          beginAtZero={beginAtZero()}
          typingSpeedUnit={typingSpeedUnit()}
          keyboardSeries={historyKeyboardSeries()}
        />

        {/* 2. Native Monkeytype HistogramChart (yellow WPM distribution) */}
        <HistogramChart
          results={normalizedResults()}
          typingSpeedUnit={typingSpeedUnit()}
        />

        {/* 3. Native Monkeytype Full TestStats Grid (exact TestStats.tsx layout) */}
        <div class="flex flex-col gap-6">
          <div class="flex items-center justify-center text-sub">
            estimated words typed{" "}
            <span class="p-5 text-5xl text-main">{detailedStats().words}</span>
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCell
              header={`highest ${getConfig.typingSpeedUnit}`}
              value={formatTypingSpeed(detailedStats().maxWpm)}
              accent
            />
            <StatCell
              header={`average ${getConfig.typingSpeedUnit}`}
              value={formatTypingSpeed(detailedStats().avgWpm)}
            />
            <StatCell
              header={`average ${getConfig.typingSpeedUnit} (last 10 tests)`}
              value={formatTypingSpeed(detailedStats().last10Wpm)}
            />

            <StatCell
              header={`highest raw ${getConfig.typingSpeedUnit}`}
              value={formatTypingSpeed(detailedStats().maxRaw)}
            />
            <StatCell
              header={`average raw ${getConfig.typingSpeedUnit}`}
              value={formatTypingSpeed(detailedStats().avgRaw)}
            />
            <StatCell
              header={`average raw ${getConfig.typingSpeedUnit} (last 10 tests)`}
              value={formatTypingSpeed(detailedStats().last10Raw)}
            />

            <StatCell
              header="highest acc"
              value={formatPercentage(detailedStats().maxAcc)}
            />
            <StatCell
              header="average acc"
              value={formatPercentage(detailedStats().avgAcc)}
            />
            <StatCell
              header="average acc (last 10 tests)"
              value={formatPercentage(detailedStats().last10Acc)}
            />

            <StatCell
              header="highest consistency"
              value={formatPercentage(detailedStats().maxConsistency)}
            />
            <StatCell
              header="average consistency"
              value={formatPercentage(detailedStats().avgConsistency)}
            />
            <StatCell
              header="average consistency (last 10 tests)"
              value={formatPercentage(detailedStats().last10Consistency)}
            />
          </div>
        </div>

        {/* 4. monkeytype2 Keystroke Heatmap (layout & physical form-factor aware) */}
        <KeyboardHeatmap
          analytics={analytics()}
          formFactor={heatmapKeyboard().formFactor}
          keyboardName={`${heatmapKeyboard().name} layout`}
          selectedKey={selectedKey()}
          onSelectKey={(k) => setSelectedKey(k)}
        />

        {/* 5. Uniform Slowest Keys & Most Missed Keys */}
        <WeakestKeysCard
          analytics={analytics()}
          onSelectKey={(k) => setSelectedKey(k)}
        />

        {/* 6. Per-Letter / Symbol Speed & Accuracy Graph */}
        <KeyPerformanceChart
          analytics={analytics()}
          onSelectKey={(k) => setSelectedKey(k)}
        />

        {/* 6. Session History Table */}
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between text-xs text-sub">
            <span>history ({filteredSessions().length})</span>
            <div class="flex items-center gap-4">
              <Button
                variant="text"
                class="p-0 text-xs"
                fa={{ icon: "fa-download", fixedWidth: true }}
                text="export json"
                onClick={() => {
                  exportMt2Json();
                  showNoticeNotification("exported stats json", {
                    durationMs: 1600,
                  });
                }}
              />
              <Show
                when={confirmReset()}
                fallback={
                  <Button
                    variant="text"
                    class="p-0 text-xs hover:text-error"
                    fa={{ icon: "fa-trash", fixedWidth: true }}
                    text="reset data"
                    onClick={() => setConfirmReset(true)}
                  />
                }
              >
                <span class="flex items-center gap-2">
                  <span class="text-error">
                    wipe {selectedKeyboardFilter() === "all" ? "all" : "board"}?
                  </span>
                  <Button
                    variant="text"
                    class="p-0 text-xs text-error"
                    text="yes"
                    onClick={() => {
                      resetMt2Data(selectedKeyboardFilter());
                      setSelectedSessionIds([]);
                      setConfirmReset(false);
                      void reconcileAllLeaderboardEntries();
                      showNoticeNotification("cleared session stats");
                    }}
                  />
                  <Button
                    variant="text"
                    class="p-0 text-xs"
                    text="no"
                    onClick={() => setConfirmReset(false)}
                  />
                </span>
              </Show>
            </div>
          </div>

          <Show when={selectedSessionIds().length > 0}>
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-(--roundness) bg-sub-alt px-3 py-2 text-xs">
              <span class="text-main">
                {selectedSessionIds().length}{" "}
                {selectedSessionIds().length === 1 ? "run" : "runs"} selected
              </span>
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sub">move to:</span>
                <select
                  aria-label="Batch target keyboard"
                  value={resolvedBatchKeyboardId()}
                  onChange={(e) => setBatchKeyboardId(e.currentTarget.value)}
                  class="max-w-[200px] cursor-pointer rounded-(--roundness) bg-bg px-2 py-1 text-xs text-text outline-none focus:ring-1 focus:ring-main"
                >
                  <For each={mt2Account.keyboards}>
                    {(kb) => (
                      <option value={kb.id}>
                        {kb.brand} - {kb.name}
                      </option>
                    )}
                  </For>
                </select>
                <Button
                  variant="button"
                  class="px-3 py-1 text-xs"
                  text="apply"
                  onClick={() => {
                    const targetId = resolvedBatchKeyboardId();
                    const ids = selectedSessionIds();
                    if (targetId.length === 0 || ids.length === 0) return;
                    reassignSessionsKeyboard(ids, targetId);
                    setSelectedSessionIds([]);
                    void reconcileAllLeaderboardEntries();
                    showNoticeNotification(
                      `moved ${ids.length} ${ids.length === 1 ? "run" : "runs"} · stats & leaderboard updated`,
                      { durationMs: 2000 },
                    );
                  }}
                />
                <Button
                  variant="text"
                  class="px-2 py-1 text-xs"
                  text="clear"
                  onClick={() => setSelectedSessionIds([])}
                />
              </div>
            </div>
          </Show>

          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="text-sub">
                  <th class="w-7 px-2 py-2 font-normal">
                    <input
                      type="checkbox"
                      aria-label="Select all visible runs"
                      class="cursor-pointer accent-main"
                      checked={(() => {
                        const visible = filteredSessions().slice(
                          0,
                          historyLimit(),
                        );
                        return (
                          visible.length > 0 &&
                          visible.every((s) =>
                            selectedSessionIds().includes(s.id),
                          )
                        );
                      })()}
                      onChange={(e) => {
                        const visibleIds = filteredSessions()
                          .slice(0, historyLimit())
                          .map((s) => s.id);
                        if (e.currentTarget.checked) {
                          setSelectedSessionIds((prev) => [
                            ...new Set([...prev, ...visibleIds]),
                          ]);
                        } else {
                          const visSet = new Set(visibleIds);
                          setSelectedSessionIds((prev) =>
                            prev.filter((id) => !visSet.has(id)),
                          );
                        }
                      }}
                    />
                  </th>
                  <th class="px-2 py-2 font-normal">wpm</th>
                  <th class="px-2 py-2 font-normal">raw</th>
                  <th class="px-2 py-2 font-normal">acc</th>
                  <th class="px-2 py-2 font-normal">cons</th>
                  <th class="px-2 py-2 font-normal">mode</th>
                  <th class="px-2 py-2 font-normal">keyboard</th>
                  <th class="px-2 py-2 font-normal whitespace-nowrap">L / R</th>
                  <th class="px-2 py-2 font-normal">date</th>
                  <th class="px-1 py-2 font-normal"></th>
                </tr>
              </thead>
              <tbody>
                <For each={filteredSessions().slice(0, historyLimit())}>
                  {(session, idx) => (
                    <tr
                      class={cn(
                        "transition-colors hover:bg-sub-alt/80",
                        idx() % 2 === 0 ? "bg-sub-alt/50" : "",
                        selectedSessionIds().includes(session.id) &&
                          "bg-sub-alt",
                      )}
                    >
                      <td class="w-7 px-2 py-2">
                        <input
                          type="checkbox"
                          aria-label={`Select run ${Math.round(session.wpm)} wpm`}
                          class="cursor-pointer accent-main"
                          checked={selectedSessionIds().includes(session.id)}
                          onChange={() => toggleSessionSelected(session.id)}
                        />
                      </td>
                      <td class="px-2 py-2 text-sm text-main">
                        {Math.round(session.wpm)}
                      </td>
                      <td class="px-2 py-2 text-sub">
                        {Math.round(session.rawWpm)}
                      </td>
                      <td class="px-2 py-2 text-text">
                        {session.acc.toFixed(1)}%
                      </td>
                      <td class="px-2 py-2 text-sub">
                        {Math.round(session.consistency)}%
                      </td>
                      <td class="px-2 py-2 whitespace-nowrap text-sub">
                        {session.mode} {session.mode2}
                        {session.punctuation ? " · p" : ""}
                      </td>
                      <td class="px-2 py-2">
                        <select
                          aria-label="Reassign session keyboard"
                          value={session.keyboardId}
                          onChange={(e) => {
                            reassignSessionKeyboard(
                              session.id,
                              e.currentTarget.value,
                            );
                            void reconcileAllLeaderboardEntries();
                          }}
                          class="max-w-[155px] cursor-pointer truncate bg-transparent text-xs text-text outline-none hover:text-main"
                        >
                          <For each={mt2Account.keyboards}>
                            {(kb) => <option value={kb.id}>{kb.name}</option>}
                          </For>
                        </select>
                      </td>
                      <td class="px-2 py-2 whitespace-nowrap text-sub">
                        {session.leftSharePct}/{session.rightSharePct}
                      </td>
                      <td class="px-2 py-2 whitespace-nowrap text-sub">
                        {format(new Date(session.timestamp), "dd MMM HH:mm")}
                      </td>
                      <td class="px-1 py-2 text-right">
                        <Button
                          variant="text"
                          class="p-1 text-sub hover:text-error"
                          fa={{ icon: "fa-times" }}
                          balloon={{
                            text: "Delete run & recalculate stats",
                            position: "left",
                          }}
                          onClick={() => {
                            deleteSession(session.id);
                            setSelectedSessionIds((prev) =>
                              prev.filter((id) => id !== session.id),
                            );
                            void reconcileAllLeaderboardEntries();
                          }}
                        />
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>

          <Show when={filteredSessions().length > historyLimit()}>
            <Button
              variant="button"
              class="w-full py-2 text-center text-xs"
              text={`load more (${filteredSessions().length - historyLimit()} remaining)`}
              onClick={() => setHistoryLimit((n) => n + 15)}
            />
          </Show>
        </div>
      </Show>
    </div>
  );
}

function StatCell(props: {
  header: string;
  value: string;
  accent?: boolean;
}): JSXElement {
  return (
    <div>
      <div class="text-sub">{props.header}</div>
      <div
        class={cn(
          "text-2xl leading-[1.1] md:text-3xl lg:text-5xl",
          props.accent ? "text-main" : "text-text",
        )}
      >
        {props.value}
      </div>
    </div>
  );
}
