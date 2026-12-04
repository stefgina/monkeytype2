import { createMemo, createSignal, For, JSXElement, Show } from "solid-js";

import type {
  ComputedAnalytics,
  HeatmapMetric,
  KeyboardFormFactor,
  LetterMetrics,
  SpaceMetrics,
} from "../../mt2/types";

import { getMt2Layout, type LayoutRowKey } from "../../mt2/layouts";
import { cn } from "../../utils/cn";
import { Button } from "../common/Button";

/**
 * Maps a normalized quality score [0 = worst, 0.5 = mid, 1 = best]
 * to muted, Monkeytype-native heatmap fills.
 */
function qualityToTint(score: number | null): {
  bg: string;
  text: string;
} {
  if (score === null) {
    return {
      bg: "var(--bg-color)",
      text: "var(--sub-color)",
    };
  }
  const clamped = Math.max(0, Math.min(1, score));
  const hue = Math.round(clamped * 138);
  return {
    bg: `hsla(${hue}, 58%, 44%, 0.34)`,
    text: "var(--text-color)",
  };
}

/** Authentic ergonomic column stagger (px) for 5/6-column split keyboards */
const LEFT_COL_STAGGER = [12, 0, -6, 0, 6];
const RIGHT_COL_STAGGER = [6, 0, -6, 0, 12, 14];

export function KeyboardHeatmap(props: {
  analytics: ComputedAnalytics;
  formFactor: KeyboardFormFactor;
  keyboardName?: string;
  selectedKey?: string | null;
  onSelectKey?: (key: string | null) => void;
}): JSXElement {
  const [metric, setMetric] = createSignal<HeatmapMetric>("speed");
  const [hoveredKey, setHoveredKey] = createSignal<string | null>(null);
  const [internalSelectedKey, setInternalSelectedKey] = createSignal<
    string | null
  >(null);

  /** Single source of truth for pinned keycap ID */
  const pinnedKeyId = (): string | null =>
    props.onSelectKey !== undefined
      ? (props.selectedKey ?? null)
      : internalSelectedKey();

  const activeKeyId = (): string | null => hoveredKey() ?? pinnedKeyId();

  const layout = createMemo(() => getMt2Layout(props.analytics.layoutId));

  const latencyBounds = createMemo(() => {
    const latencies = Object.values(props.analytics.letters)
      .map((l) => l.avgLatencyMs)
      .filter((v): v is number => v !== null && v > 0)
      .sort((a, b) => a - b);
    if (latencies.length === 0) return { min: 80, max: 260 };
    // Use robust percentile bounds (p5..p90) when enough keys are sampled so a
    // single extreme outlier (e.g. 2000ms) clamps to deep red instead of washing
    // the rest of the keyboard out to green.
    const rawMin = latencies[0] ?? 80;
    const rawMax = latencies[latencies.length - 1] ?? 260;
    const min =
      latencies.length >= 6
        ? (latencies[Math.floor((latencies.length - 1) * 0.05)] ?? rawMin)
        : rawMin;
    const max =
      latencies.length >= 6
        ? (latencies[Math.floor((latencies.length - 1) * 0.9)] ?? rawMax)
        : rawMax;
    if (max - min < 25) {
      return { min: Math.max(40, min - 20), max: max + 20 };
    }
    return { min, max };
  });

  const getKeyScore = (item: LetterMetrics | SpaceMetrics): number | null => {
    if (metric() === "speed") {
      if (item.avgLatencyMs === null) return null;
      const { min, max } = latencyBounds();
      return 1 - (item.avgLatencyMs - min) / (max - min);
    }
    if (item.accuracy === null) return null;
    return (item.accuracy - 75) / 25;
  };

  const inspectedItem = createMemo<LetterMetrics | SpaceMetrics | null>(() => {
    const key = activeKeyId();
    if (key === null || key.length === 0) return null;
    if (key === " " || key === "space-l" || key === "space-r") {
      return props.analytics.space;
    }
    return props.analytics.letters[key] ?? null;
  });

  const handleKeyClick = (id: string): void => {
    const current = pinnedKeyId();
    const next = current === id ? null : id;
    if (props.onSelectKey !== undefined) {
      props.onSelectKey(next);
    } else {
      setInternalSelectedKey(next);
    }
  };

  const renderKeycap = (
    keyDef: LayoutRowKey,
    extraStyle?: Record<string, string>,
  ): JSXElement => {
    const metrics = () => props.analytics.letters[keyDef.key];
    const tint = () => {
      const m = metrics();
      return qualityToTint(m ? getKeyScore(m) : null);
    };
    const isPinned = () => pinnedKeyId() === keyDef.key;

    const subValue = () => {
      const m = metrics();
      if (!m) return "";
      if (metric() === "speed") {
        return m.avgLatencyMs !== null ? `${Math.round(m.avgLatencyMs)}` : "";
      }
      return m.accuracy !== null ? `${Math.round(m.accuracy)}%` : "";
    };

    return (
      <div
        role="button"
        tabIndex={0}
        onMouseEnter={() => setHoveredKey(keyDef.key)}
        onMouseLeave={() => setHoveredKey(null)}
        onFocus={() => setHoveredKey(keyDef.key)}
        onBlur={() => setHoveredKey(null)}
        onClick={() => handleKeyClick(keyDef.key)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleKeyClick(keyDef.key);
          }
        }}
        class={cn(
          "flex h-10 w-9 cursor-pointer flex-col items-center justify-center rounded-(--roundness) font-mono transition-opacity duration-100 select-none hover:opacity-90 focus:outline-none sm:h-11 sm:w-11",
          isPinned() && "ring-2 ring-main",
        )}
        style={{
          "background-color": tint().bg,
          color: tint().text,
          ...extraStyle,
        }}
      >
        <span class="text-xs leading-none font-medium uppercase sm:text-sm">
          {keyDef.key}
        </span>
        <Show when={subValue() !== ""}>
          <span class="mt-0.5 text-[0.6rem] leading-none opacity-75">
            {subValue()}
          </span>
        </Show>
      </div>
    );
  };

  const renderSpacebar = (
    id: string,
    label: string,
    widthClass: string,
  ): JSXElement => {
    const tint = () => qualityToTint(getKeyScore(props.analytics.space));
    const isPinned = () => pinnedKeyId() === id;
    return (
      <div
        role="button"
        tabIndex={0}
        onMouseEnter={() => setHoveredKey(id)}
        onMouseLeave={() => setHoveredKey(null)}
        onFocus={() => setHoveredKey(id)}
        onBlur={() => setHoveredKey(null)}
        onClick={() => handleKeyClick(id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleKeyClick(id);
          }
        }}
        class={cn(
          "flex h-9 cursor-pointer items-center justify-center gap-2 rounded-(--roundness) font-mono text-[0.7rem] transition-opacity duration-100 select-none hover:opacity-90 focus:outline-none",
          widthClass,
          isPinned() && "ring-2 ring-main",
        )}
        style={{
          "background-color": tint().bg,
          color: tint().text,
        }}
      >
        <span class="opacity-80">{label}</span>
        <Show when={props.analytics.space.avgLatencyMs !== null}>
          <span class="opacity-65">
            {Math.round(props.analytics.space.avgLatencyMs ?? 0)}ms
          </span>
        </Show>
      </div>
    );
  };

  /** Split rows into Left-hand and Right-hand slices for split/columnar/alice layouts */
  const splitRows = createMemo(() =>
    layout().rows.map((row) => ({
      left: row.filter((k) => k.hand === "left"),
      right: row.filter((k) => k.hand === "right"),
    })),
  );

  /** Build column matrices for split columnar boards (supports 5L + 5/6R for symbols) */
  const columnarHalves = createMemo(() => {
    const rows = splitRows();
    const leftCount = Math.max(5, ...rows.map((r) => r.left.length));
    const rightCount = Math.max(5, ...rows.map((r) => r.right.length));

    const leftCols: (LayoutRowKey | null)[][] = Array.from(
      { length: leftCount },
      () => [null, null, null],
    );
    const rightCols: (LayoutRowKey | null)[][] = Array.from(
      { length: rightCount },
      () => [null, null, null],
    );

    rows.forEach((row, rIdx) => {
      const leftOffset = Math.max(0, leftCount - row.left.length);
      row.left.forEach((k, i) => {
        const colIdx = leftOffset + i;
        const col = leftCols[colIdx];
        if (col !== undefined) col[rIdx] = k;
      });
      row.right.forEach((k, i) => {
        const col = rightCols[i];
        if (col !== undefined) col[rIdx] = k;
      });
    });

    return { leftCols, rightCols };
  });

  const leftHand = () => props.analytics.leftHand;
  const rightHand = () => props.analytics.rightHand;
  const balance = () => props.analytics.handBalance;

  return (
    <div class="flex flex-col gap-5 rounded-(--roundness) bg-sub-alt px-5 py-5">
      {/* Compact Header */}
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <div class="flex flex-wrap items-baseline gap-2.5">
          <span class="text-xs text-sub">keystroke heatmap</span>
          <Show when={props.keyboardName}>
            <span class="text-xs text-text">{props.keyboardName}</span>
          </Show>
        </div>

        <div class="flex items-center gap-3 text-xs">
          <Button
            variant="text"
            active={metric() === "speed"}
            class="p-0 text-xs"
            text="speed"
            onClick={() => setMetric("speed")}
          />
          <Button
            variant="text"
            active={metric() === "accuracy"}
            class="p-0 text-xs"
            text="accuracy"
            onClick={() => setMetric("accuracy")}
          />
        </div>
      </div>

      {/* Physical Keyboard Layout Renderer */}
      <div class="flex flex-col items-center overflow-x-auto py-3">
        {/* 1. Split Columnar / Contoured */}
        <Show when={props.formFactor === "split_columnar"}>
          <div class="flex items-start gap-8 pb-3 sm:gap-14">
            {/* Left Half */}
            <div class="flex flex-col items-end gap-4">
              <div class="flex gap-1.5 pt-2">
                <For each={columnarHalves().leftCols}>
                  {(col, cIdx) => (
                    <div
                      class="flex flex-col gap-1.5"
                      style={{
                        transform: `translateY(${LEFT_COL_STAGGER[cIdx()] ?? 0}px)`,
                      }}
                    >
                      <For each={col}>
                        {(keyDef) => (
                          <Show
                            when={keyDef}
                            fallback={
                              <div class="h-10 w-9 sm:h-11 sm:w-11"></div>
                            }
                          >
                            {(k) => renderKeycap(k())}
                          </Show>
                        )}
                      </For>
                    </div>
                  )}
                </For>
              </div>
              <div
                class="flex gap-1.5 pt-2 pr-1"
                style={{ transform: "rotate(10deg)" }}
              >
                <div class="grid h-9 w-11 place-items-center rounded-(--roundness) bg-bg/60 font-mono text-[0.62rem] text-sub">
                  bksp
                </div>
                {renderSpacebar("space-l", "thumb", "w-22 px-1.5")}
              </div>
            </div>

            {/* Right Half */}
            <div class="flex flex-col items-start gap-4">
              <div class="flex gap-1.5 pt-2">
                <For each={columnarHalves().rightCols}>
                  {(col, cIdx) => (
                    <div
                      class="flex flex-col gap-1.5"
                      style={{
                        transform: `translateY(${RIGHT_COL_STAGGER[cIdx()] ?? 0}px)`,
                      }}
                    >
                      <For each={col}>
                        {(keyDef) => (
                          <Show
                            when={keyDef}
                            fallback={
                              <div class="h-10 w-9 sm:h-11 sm:w-11"></div>
                            }
                          >
                            {(k) => renderKeycap(k())}
                          </Show>
                        )}
                      </For>
                    </div>
                  )}
                </For>
              </div>
              <div
                class="flex gap-1.5 pt-2 pl-1"
                style={{ transform: "rotate(-10deg)" }}
              >
                {renderSpacebar("space-r", "space", "w-22 px-1.5")}
                <div class="grid h-9 w-11 place-items-center rounded-(--roundness) bg-bg/60 font-mono text-[0.62rem] text-sub">
                  enter
                </div>
              </div>
            </div>
          </div>
        </Show>

        {/* 2. Split Staggered */}
        <Show when={props.formFactor === "split_staggered"}>
          <div class="flex items-start gap-7 sm:gap-12">
            <div class="flex flex-col gap-1.5">
              <For each={splitRows()}>
                {(row, rIdx) => (
                  <div
                    class="flex gap-1.5"
                    style={{ "padding-left": `${rIdx() * 11}px` }}
                  >
                    <For each={row.left}>{(k) => renderKeycap(k)}</For>
                  </div>
                )}
              </For>
              <div class="mt-1 flex justify-end pr-1">
                {renderSpacebar("space-l", "space", "w-28")}
              </div>
            </div>

            <div class="flex flex-col gap-1.5">
              <For each={splitRows()}>
                {(row, rIdx) => (
                  <div
                    class="flex gap-1.5"
                    style={{ "padding-left": `${rIdx() * 11}px` }}
                  >
                    <For each={row.right}>{(k) => renderKeycap(k)}</For>
                  </div>
                )}
              </For>
              <div class="mt-1 flex justify-start pl-1">
                {renderSpacebar("space-r", "space", "w-28")}
              </div>
            </div>
          </div>
        </Show>

        {/* 3. Alice / Arisu Angled Split */}
        <Show when={props.formFactor === "alice"}>
          <div class="flex items-start gap-6 py-2 sm:gap-10">
            <div
              class="flex origin-bottom flex-col gap-1.5"
              style={{ transform: "rotate(-6deg)" }}
            >
              <For each={splitRows()}>
                {(row, rIdx) => (
                  <div
                    class="flex gap-1.5"
                    style={{ "padding-left": `${rIdx() * 10}px` }}
                  >
                    <For each={row.left}>{(k) => renderKeycap(k)}</For>
                  </div>
                )}
              </For>
              <div class="mt-1 flex justify-end">
                {renderSpacebar("space-l", "space", "w-24")}
              </div>
            </div>

            <div
              class="flex origin-bottom flex-col gap-1.5"
              style={{ transform: "rotate(6deg)" }}
            >
              <For each={splitRows()}>
                {(row, rIdx) => (
                  <div
                    class="flex gap-1.5"
                    style={{ "padding-left": `${rIdx() * 10}px` }}
                  >
                    <For each={row.right}>{(k) => renderKeycap(k)}</For>
                  </div>
                )}
              </For>
              <div class="mt-1 flex justify-start">
                {renderSpacebar("space-r", "space", "w-24")}
              </div>
            </div>
          </div>
        </Show>

        {/* 4. Ortholinear Grid */}
        <Show when={props.formFactor === "ortholinear"}>
          <div class="flex flex-col items-center gap-1.5">
            <For each={splitRows()}>
              {(row) => (
                <div class="flex items-center gap-1.5">
                  <div
                    class="flex justify-end gap-1.5"
                    style={{ width: "calc(5 * 2.75rem + 4 * 0.375rem)" }}
                  >
                    <For each={row.left}>{(k) => renderKeycap(k)}</For>
                  </div>
                  <div
                    class="flex justify-start gap-1.5"
                    style={{ width: "calc(6 * 2.75rem + 5 * 0.375rem)" }}
                  >
                    <For each={row.right}>{(k) => renderKeycap(k)}</For>
                  </div>
                </div>
              )}
            </For>
            <div class="mt-0.5 flex items-center gap-1.5">
              <div class="h-9 w-11 rounded-(--roundness) bg-bg/50"></div>
              {renderSpacebar(" ", "space", "w-24")}
              <div class="h-9 w-11 rounded-(--roundness) bg-bg/50"></div>
            </div>
          </div>
        </Show>

        {/* 5. Standard Staggered */}
        <Show when={props.formFactor === "staggered"}>
          <div class="flex flex-col items-center gap-1.5">
            <For each={layout().rows}>
              {(row, rowIndex) => (
                <div
                  class="flex items-center gap-1.5"
                  style={{ "padding-left": `${rowIndex() * 18}px` }}
                >
                  <For each={row}>
                    {(keyDef, keyIdx) => {
                      const isSplitLine = () =>
                        keyIdx() > 0 && row[keyIdx() - 1]?.hand !== keyDef.hand;
                      return (
                        <>
                          <Show when={isSplitLine()}>
                            <div class="mx-0.5 h-6 w-px bg-sub/25"></div>
                          </Show>
                          {renderKeycap(keyDef)}
                        </>
                      );
                    }}
                  </For>
                </div>
              )}
            </For>
            <div class="mt-0.5 flex justify-center">
              {renderSpacebar(" ", "space", "w-56 sm:w-64")}
            </div>
          </div>
        </Show>
      </div>

      {/* Footer: persistent fixed-height key inspector + L/R summary */}
      <div class="flex flex-col gap-2 border-t border-bg pt-3 text-xs text-sub">
        <div class="flex min-h-6 flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
          <Show
            when={inspectedItem()}
            fallback={
              <span class="text-sub">hover or click a key to inspect</span>
            }
          >
            {(item) => (
              <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span class="font-semibold text-main uppercase">
                  {item().key === " " ? "space" : item().key}
                </span>
                <span>
                  {item().hand === "thumb" ? "thumb" : `${item().hand} hand`}
                </span>
                <span class="text-main">
                  {(() => {
                    const wpm = item().wpm;
                    return wpm !== null ? `${Math.round(wpm)} wpm` : "—";
                  })()}
                </span>
                <span class="text-text">
                  {(() => {
                    const ms = item().avgLatencyMs;
                    return ms !== null ? `${Math.round(ms)} ms` : "—";
                  })()}
                </span>
                <span class="text-text">
                  {(() => {
                    const acc = item().accuracy;
                    return acc !== null ? `${acc.toFixed(1)}% acc` : "—";
                  })()}
                </span>
                <span>
                  {item().hits} hits · {item().misses} misses
                </span>
              </div>
            )}
          </Show>

          <div class="ml-auto flex shrink-0 items-center gap-2 text-[0.7rem]">
            <span>{metric() === "speed" ? "slow" : "low"}</span>
            <div
              class="h-1.5 w-20 rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, hsla(0,60%,46%,0.75), hsla(45,65%,46%,0.75), hsla(138,58%,44%,0.75))",
              }}
            ></div>
            <span>{metric() === "speed" ? "fast" : "100%"}</span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span>
            left{" "}
            <span class="text-main">
              {(() => {
                const wpm = leftHand().wpm;
                return wpm !== null ? `${Math.round(wpm)} wpm` : "—";
              })()}
            </span>{" "}
            ({balance().leftSharePct}%
            {(() => {
              const acc = leftHand().accuracy;
              return acc !== null ? ` · ${acc.toFixed(1)}%` : "";
            })()}
            )
          </span>
          <span>
            right{" "}
            <span class="text-main">
              {(() => {
                const wpm = rightHand().wpm;
                return wpm !== null ? `${Math.round(wpm)} wpm` : "—";
              })()}
            </span>{" "}
            ({balance().rightSharePct}%
            {(() => {
              const acc = rightHand().accuracy;
              return acc !== null ? ` · ${acc.toFixed(1)}%` : "";
            })()}
            )
          </span>
          <Show when={props.analytics.space.avgLatencyMs}>
            {(spaceMs) => (
              <span>
                space <span class="text-text">{Math.round(spaceMs())} ms</span>
              </span>
            )}
          </Show>
        </div>
      </div>
    </div>
  );
}
