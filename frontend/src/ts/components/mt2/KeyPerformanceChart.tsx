import { createMemo, createSignal, JSXElement, Show } from "solid-js";

import type { ComputedAnalytics, HeatmapMetric } from "../../mt2/types";

import { ALL_TRACKED_KEYS } from "../../mt2/analytics";
import { getTheme } from "../../theme/state";
import { Button } from "../common/Button";
import { ChartJs } from "../common/ChartJs";

/**
 * Per-letter / per-symbol performance bar chart using Monkeytype's native ChartJs.
 * Placed below Slowest & Most Missed Keys with matching speed | accuracy toggles.
 */
export function KeyPerformanceChart(props: {
  analytics: ComputedAnalytics;
  onSelectKey?: (key: string) => void;
}): JSXElement {
  const [metric, setMetric] = createSignal<HeatmapMetric>("speed");

  /** All typed letters & symbols in canonical order (a-z followed by symbols) */
  const entries = createMemo(() => {
    const mode = metric();
    return ALL_TRACKED_KEYS.map((k) => props.analytics.letters[k]).filter(
      (item): item is NonNullable<typeof item> => {
        if (!item) return false;
        if (mode === "speed") {
          return item.wpm !== null && item.latencyCount > 0;
        }
        return item.accuracy !== null && item.hits + item.misses > 0;
      },
    );
  });

  const avgSpeedWpm = createMemo(() => {
    const list = entries();
    if (list.length === 0) return null;
    const sum = list.reduce((acc, it) => acc + (it.wpm ?? 0), 0);
    return Math.round(sum / list.length);
  });

  return (
    <div class="flex flex-col gap-4 rounded-(--roundness) bg-sub-alt px-5 py-5">
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <span class="text-xs text-sub">per-key breakdown</span>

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

      <Show
        when={entries().length > 0}
        fallback={
          <div class="grid h-44 place-items-center text-xs text-sub">
            no per-key data yet
          </div>
        }
      >
        <div class="h-56 w-full">
          <ChartJs
            name="Mt2KeyPerformanceChart"
            type="bar"
            data={{
              labels: entries().map((e) => e.key.toUpperCase()),
              datasets: [
                {
                  label: metric() === "speed" ? "wpm" : "accuracy",
                  data: entries().map((e) =>
                    metric() === "speed"
                      ? Math.round(e.wpm ?? 0)
                      : Math.round((e.accuracy ?? 0) * 10) / 10,
                  ),
                  backgroundColor: entries().map((e) => {
                    if (metric() === "accuracy" && e.misses > 0) {
                      return getTheme().error;
                    }
                    return getTheme().main;
                  }),
                  borderRadius: 3,
                  maxBarThickness: 28,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              onClick: (_event, elements) => {
                const idx = elements[0]?.index;
                if (idx !== undefined) {
                  const target = entries()[idx];
                  if (target) props.onSelectKey?.(target.key);
                }
              },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: {
                    color: getTheme().sub,
                    autoSkip: false,
                    font: { size: 11 },
                  },
                },
                y: {
                  beginAtZero: metric() === "speed",
                  min: metric() === "accuracy" ? 0 : undefined,
                  max: metric() === "accuracy" ? 100 : undefined,
                  title: {
                    display: true,
                    text: metric() === "speed" ? "wpm" : "accuracy (%)",
                    color: getTheme().sub,
                  },
                  ticks: {
                    color: getTheme().sub,
                  },
                  grid: {
                    color: "rgba(255,255,255,0.04)",
                  },
                },
              },
              plugins: {
                annotation: {
                  annotations: (() => {
                    const avg = avgSpeedWpm();
                    if (metric() !== "speed" || avg === null) return [];
                    return [
                      {
                        type: "line" as const,
                        yMin: avg,
                        yMax: avg,
                        borderColor: getTheme().sub,
                        borderWidth: 1,
                        borderDash: [4, 4],
                        label: {
                          display: true,
                          content: `avg ${avg} wpm`,
                          position: "end" as const,
                          backgroundColor: getTheme().bg,
                          color: getTheme().sub,
                          font: { size: 10 },
                        },
                      },
                    ];
                  })(),
                },
                tooltip: {
                  animation: { duration: 150 },
                  callbacks: {
                    title: (items) => {
                      const idx = items[0]?.dataIndex;
                      if (idx === undefined) return "";
                      const item = entries()[idx];
                      if (!item) return "";
                      return `Key ${item.key.toUpperCase()} (${item.hand} hand)`;
                    },
                    label: (ctx) => {
                      const item = entries()[ctx.dataIndex];
                      if (!item) return "";
                      const speedStr =
                        item.wpm !== null && item.avgLatencyMs !== null
                          ? `${Math.round(item.wpm)} wpm (${Math.round(item.avgLatencyMs)} ms)`
                          : "—";
                      const accStr =
                        item.accuracy !== null
                          ? `${item.accuracy.toFixed(1)}% acc (${item.hits} hits, ${item.misses} misses)`
                          : "—";
                      return metric() === "speed"
                        ? [`speed: ${speedStr}`, `acc: ${accStr}`]
                        : [`acc: ${accStr}`, `speed: ${speedStr}`];
                    },
                  },
                },
              },
            }}
          />
        </div>
      </Show>
    </div>
  );
}
