import { createSignal, For, JSXElement, Show } from "solid-js";

import type { ComputedAnalytics } from "../../mt2/types";

import { Button } from "../common/Button";

/**
 * Uniform Monkeytype-native two-card breakdown matching the PB bar geometry:
 * - Left card: slowest keys (expands to all statistically slower outliers >= mean + 0.75σ)
 * - Right card: most missed keys (red title font; expands to all missed keys)
 */
export function WeakestKeysCard(props: {
  analytics: ComputedAnalytics;
  onSelectKey?: (key: string) => void;
}): JSXElement {
  const [expandSlowest, setExpandSlowest] = createSignal(false);
  const [expandMissed, setExpandMissed] = createSignal(false);

  const canExpandSlowest = () =>
    props.analytics.statisticallySlowKeys.length > 3;
  const visibleSlowest = () =>
    expandSlowest()
      ? props.analytics.statisticallySlowKeys
      : props.analytics.slowestKeys;

  const canExpandMissed = () => props.analytics.allMissedKeys.length > 3;
  const visibleMissed = () =>
    expandMissed()
      ? props.analytics.allMissedKeys
      : props.analytics.mostMissedKeys;

  return (
    <div class="grid items-start gap-6 lg:grid-cols-2">
      {/* Slowest keys — expands to statistically slower distribution outliers */}
      <div class="flex flex-col gap-3 rounded-(--roundness) bg-sub-alt px-4 py-5">
        <div class="flex items-center justify-between gap-2 px-1">
          <div class="flex items-baseline gap-2">
            <span class="text-xs text-sub">slowest keys</span>
            <Show
              when={
                expandSlowest() ? props.analytics.latencyDistribution : null
              }
            >
              {(dist) => (
                <span class="text-[0.65rem] text-sub/70">
                  &gt; {Math.round(dist().thresholdMs)} ms (+0.75σ)
                </span>
              )}
            </Show>
          </div>

          <Show when={canExpandSlowest()}>
            <Button
              variant="text"
              class="gap-1 p-0 text-[0.7rem]"
              fa={{
                icon: expandSlowest() ? "fa-chevron-up" : "fa-chevron-down",
              }}
              text={
                expandSlowest()
                  ? "less"
                  : `+${props.analytics.statisticallySlowKeys.length - 3}`
              }
              balloon={{
                text: expandSlowest()
                  ? "Show top 3"
                  : `Show all ${props.analytics.statisticallySlowKeys.length} statistically slower keys (> +0.75σ)`,
                position: "up",
              }}
              onClick={() => setExpandSlowest((v) => !v)}
            />
          </Show>
        </div>

        <Show
          when={visibleSlowest().length > 0}
          fallback={<div class="py-3 text-center text-sm text-sub">-</div>}
        >
          <div class="grid grid-cols-3 gap-y-3 text-center">
            <For each={visibleSlowest()}>
              {(item) => (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => props.onSelectKey?.(item.key)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      props.onSelectKey?.(item.key);
                    }
                  }}
                  class="flex cursor-pointer flex-col items-center gap-0.5 rounded-(--roundness) px-2 py-1 transition-colors hover:bg-bg/60 focus:outline-none"
                >
                  <span class="text-3xl text-main uppercase">{item.key}</span>
                  <span class="text-sm text-text">
                    {Math.round(item.avgLatencyMs ?? 0)} ms
                  </span>
                  <span class="text-xs text-sub">
                    {item.wpm !== null ? `${Math.round(item.wpm)} wpm` : "-"}
                    <Show when={expandSlowest() ? item.zScore : null}>
                      {(z) => ` · +${z().toFixed(1)}σ`}
                    </Show>
                    <Show when={!expandSlowest()}>{` · ${item.hand}`}</Show>
                  </span>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>

      {/* Most missed keys — neutral title with subtle red detail; actual missed keys in red */}
      <div class="flex flex-col gap-3 rounded-(--roundness) bg-sub-alt px-4 py-5">
        <div class="flex items-center justify-between gap-2 px-1">
          <div class="flex items-center gap-2">
            <span class="inline-block h-1.5 w-1.5 rounded-full bg-error"></span>
            <span class="text-xs text-sub">most missed keys</span>
          </div>

          <Show when={canExpandMissed()}>
            <Button
              variant="text"
              class="gap-1 p-0 text-[0.7rem]"
              fa={{
                icon: expandMissed() ? "fa-chevron-up" : "fa-chevron-down",
              }}
              text={
                expandMissed()
                  ? "less"
                  : `+${props.analytics.allMissedKeys.length - 3}`
              }
              balloon={{
                text: expandMissed()
                  ? "Show top 3"
                  : `Show all ${props.analytics.allMissedKeys.length} missed keys`,
                position: "up",
              }}
              onClick={() => setExpandMissed((v) => !v)}
            />
          </Show>
        </div>

        <Show
          when={visibleMissed().length > 0}
          fallback={<div class="py-3 text-center text-sm text-sub">-</div>}
        >
          <div class="grid grid-cols-3 gap-y-3 text-center">
            <For each={visibleMissed()}>
              {(item) => (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => props.onSelectKey?.(item.key)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      props.onSelectKey?.(item.key);
                    }
                  }}
                  class="flex cursor-pointer flex-col items-center gap-0.5 rounded-(--roundness) px-2 py-1 transition-colors hover:bg-bg/60 focus:outline-none"
                >
                  <span class="text-3xl text-error uppercase">{item.key}</span>
                  <span class="text-sm text-text">
                    {item.misses} {item.misses === 1 ? "miss" : "misses"}
                  </span>
                  <span class="text-xs text-sub">
                    {item.accuracy !== null
                      ? `${item.accuracy.toFixed(0)}%`
                      : "-"}{" "}
                    · {item.hand}
                  </span>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>
    </div>
  );
}
