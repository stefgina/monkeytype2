import { createMemo, createSignal, For, JSXElement, Show } from "solid-js";

import type { StatsScope } from "../../mt2/types";
import type { EventLog } from "../../test/engine/events/types";

import {
  aggregateSessionKeyStats,
  computeAnalytics,
  extractKeystrokeStatsFromEventLog,
} from "../../mt2/analytics";
import {
  exportMt2Json,
  getActiveKeyboard,
  lastRecordedSession,
  mt2Account,
  reassignSessionKeyboard,
  resetMt2Data,
} from "../../mt2/store";
import { navigate } from "../../router/navigate";
import { getIsScreenshotting } from "../../states/core";
import { showNoticeNotification } from "../../states/notifications";
import { Button } from "../common/Button";
import { KeyboardHeatmap } from "./KeyboardHeatmap";
import { KeyPerformanceChart } from "./KeyPerformanceChart";
import { WeakestKeysCard } from "./WeakestKeysCard";

export function PostTestAnalyticsPanel(props: {
  eventLog: EventLog;
}): JSXElement {
  const [scope, setScope] = createSignal<StatsScope>("session");
  const [selectedKey, setSelectedKey] = createSignal<string | null>(null);
  const [confirmReset, setConfirmReset] = createSignal(false);

  const activeKeyboard = createMemo(() => {
    const sess = lastRecordedSession();
    if (sess) {
      return (
        mt2Account.keyboards.find((k) => k.id === sess.keyboardId) ??
        getActiveKeyboard()
      );
    }
    return getActiveKeyboard();
  });

  const keyboardSessions = createMemo(() => {
    const kbId = activeKeyboard().id;
    return mt2Account.sessions.filter((s) => s.keyboardId === kbId);
  });

  const sessionStats = createMemo(() =>
    extractKeystrokeStatsFromEventLog(props.eventLog),
  );

  const analytics = createMemo(() => {
    const currentScope = scope();
    const layoutId = activeKeyboard().defaultLayout;

    if (currentScope === "session") {
      const { letterStats, spaceStats, patternStats, wordStats } =
        sessionStats();
      return computeAnalytics(
        letterStats,
        spaceStats,
        layoutId,
        patternStats,
        wordStats,
      );
    }
    if (currentScope === "keyboard") {
      const agg = aggregateSessionKeyStats(keyboardSessions());
      return computeAnalytics(
        agg.letterStats,
        agg.spaceStats,
        layoutId,
        agg.patternStats,
        agg.wordStats,
      );
    }
    const agg = aggregateSessionKeyStats(mt2Account.sessions);
    return computeAnalytics(
      agg.letterStats,
      agg.spaceStats,
      layoutId,
      agg.patternStats,
      agg.wordStats,
    );
  });

  return (
    <Show when={!getIsScreenshotting()}>
      <section class="mt-8 flex flex-col gap-4">
        {/* Clean minimal header bar */}
        <div class="flex flex-wrap items-center justify-between gap-3 px-1 text-xs">
          <div class="flex flex-wrap items-center gap-3">
            <Show when={lastRecordedSession()}>
              {(sess) => (
                <label class="flex items-center gap-2 text-sub">
                  <span
                    class="inline-block h-2 w-2 rounded-full border border-text/30"
                    style={{
                      "background-color": activeKeyboard().switchColor,
                    }}
                  ></span>
                  <select
                    aria-label="Session keyboard setup"
                    value={sess().keyboardId}
                    onChange={(e) => {
                      reassignSessionKeyboard(sess().id, e.currentTarget.value);
                      const kb = mt2Account.keyboards.find(
                        (k) => k.id === e.currentTarget.value,
                      );
                      if (kb) {
                        showNoticeNotification(
                          `assigned to ${kb.brand} → ${kb.name}`,
                          {
                            durationMs: 1600,
                          },
                        );
                      }
                    }}
                    class="cursor-pointer bg-transparent text-xs text-text outline-none hover:text-main"
                  >
                    <For each={mt2Account.keyboards}>
                      {(kb) => <option value={kb.id}>{kb.name}</option>}
                    </For>
                  </select>
                </label>
              )}
            </Show>
            <span class="text-sub">{activeKeyboard().switchName}</span>
          </div>

          {/* Quiet text-variant scope switcher */}
          <div class="flex items-center gap-4">
            <Button
              variant="text"
              active={scope() === "session"}
              class="p-0 text-xs"
              text="current test"
              onClick={() => setScope("session")}
            />
            <Button
              variant="text"
              active={scope() === "keyboard"}
              class="p-0 text-xs"
              text={`this board (${keyboardSessions().length})`}
              onClick={() => setScope("keyboard")}
            />
            <Button
              variant="text"
              active={scope() === "lifetime"}
              class="p-0 text-xs"
              text={`all-time (${mt2Account.sessions.length})`}
              onClick={() => setScope("lifetime")}
            />
          </div>
        </div>

        <KeyboardHeatmap
          analytics={analytics()}
          formFactor={activeKeyboard().formFactor}
          keyboardName={`${activeKeyboard().name} layout`}
          selectedKey={selectedKey()}
          onSelectKey={(k) => setSelectedKey(k)}
        />

        <WeakestKeysCard
          analytics={analytics()}
          onSelectKey={(k) => setSelectedKey(k)}
        />

        <KeyPerformanceChart
          analytics={analytics()}
          onSelectKey={(k) => setSelectedKey(k)}
        />

        {/* Quiet Monkeytype-style footer links */}
        <div class="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-sub">
          <Button
            variant="text"
            class="p-0 text-xs"
            fa={{ icon: "fa-chart-bar", fixedWidth: true }}
            text="all keyboard stats"
            onClick={() => void navigate({ to: "/account" })}
          />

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
                <span class="text-error">clear all?</span>
                <Button
                  variant="text"
                  class="p-0 text-xs text-error"
                  text="yes"
                  onClick={() => {
                    resetMt2Data("all");
                    setConfirmReset(false);
                    setScope("session");
                    showNoticeNotification("cleared saved stats");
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
      </section>
    </Show>
  );
}
