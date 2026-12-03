import { format } from "date-fns/format";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  JSXElement,
  Show,
} from "solid-js";

import type { KeyboardFormFactor } from "../../mt2/types";

import { syncUser } from "../../mt2/cloud-sync";
import { FORM_FACTORS, getFormFactorInfo } from "../../mt2/keyboard-db";
import {
  fetchMt2Leaderboard,
  LEADERBOARD_MODES,
  type LeaderboardModeKey,
  type Mt2LeaderboardEntry,
} from "../../mt2/leaderboard";
import { mt2Account } from "../../mt2/store";
import { showModal } from "../../states/modals";
import { cn } from "../../utils/cn";
import { Button } from "../common/Button";
import { Fa } from "../common/Fa";
import { LoadingCircle } from "../common/LoadingCircle";

type DisplayLeaderboardEntry = Mt2LeaderboardEntry & {
  isLocalPreview?: boolean;
};

export function Mt2Leaderboard(): JSXElement {
  const [modeKey, setModeKey] = createSignal<LeaderboardModeKey>("time_15");
  const [category, setCategory] = createSignal<KeyboardFormFactor | "all">(
    "all",
  );
  const [remoteEntries, setRemoteEntries] = createSignal<Mt2LeaderboardEntry[]>(
    [],
  );
  const [loading, setLoading] = createSignal(true);
  const [refreshTick, setRefreshTick] = createSignal(0);

  createEffect(() => {
    const mk = modeKey();
    const cat = category();
    refreshTick();
    let cancelled = false;
    setLoading(true);
    void fetchMt2Leaderboard(mk, cat)
      .then((res) => {
        if (!cancelled) {
          setRemoteEntries(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteEntries([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  });

  // For signed-out users: compute their best local score for the active bucket
  // so they can preview where they'd rank against registered scores.
  const localPreviewEntry = createMemo<DisplayLeaderboardEntry | null>(() => {
    if (syncUser() !== null) return null;
    const modeDef = LEADERBOARD_MODES.find((m) => m.key === modeKey());
    if (modeDef === undefined) return null;
    const cat = category();

    let best: DisplayLeaderboardEntry | null = null;
    for (const s of mt2Account.sessions) {
      if (s.mode !== modeDef.mode || s.mode2 !== modeDef.mode2) continue;
      if (s.wpm <= 0 || s.acc < 50) continue;
      const kb = mt2Account.keyboards.find((k) => k.id === s.keyboardId);
      const ff: KeyboardFormFactor = kb?.formFactor ?? "staggered";
      if (cat !== "all" && ff !== cat) continue;
      if (best === null || s.wpm > best.wpm) {
        best = {
          uid: "__local__",
          displayName: "you",
          wpm: Math.round(s.wpm * 100) / 100,
          rawWpm: Math.round(s.rawWpm * 100) / 100,
          acc: Math.round(s.acc * 100) / 100,
          consistency: Math.round(s.consistency * 100) / 100,
          timestamp: s.timestamp,
          keyboardBrand: kb?.brand ?? "",
          keyboardName: kb?.name ?? s.keyboardName,
          formFactor: ff,
          switchName: kb?.switchName ?? "—",
          switchColor: kb?.switchColor ?? "#646669",
          layout: s.layout,
          isLocalPreview: true,
        };
      }
    }
    return best;
  });

  const entries = createMemo<DisplayLeaderboardEntry[]>(() => {
    const base: DisplayLeaderboardEntry[] = [...remoteEntries()];
    const local = localPreviewEntry();
    if (local !== null) {
      base.push(local);
      base.sort((a, b) => b.wpm - a.wpm);
    }
    return base;
  });

  const myRank = createMemo(() => {
    const u = syncUser();
    const targetUid = u !== null ? u.uid : "__local__";
    const idx = entries().findIndex((e) => e.uid === targetUid);
    if (idx < 0) return null;
    const entry = entries()[idx];
    return entry !== undefined ? { rank: idx + 1, entry } : null;
  });

  return (
    <div class="content-grid flex flex-col gap-6">
      {/* Header */}
      <div class="flex flex-wrap items-center justify-between gap-4 rounded-(--roundness) bg-sub-alt px-6 py-5">
        <div class="flex items-center gap-3.5">
          <div class="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-bg text-xl text-main">
            <Fa icon="fa-crown" />
          </div>
          <div class="flex flex-col gap-0.5">
            <span class="text-2xl text-text">leaderboards</span>
            <Show
              when={syncUser() !== null}
              fallback={
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-sub">
                  <Show when={myRank()}>
                    {(r) => (
                      <span>
                        local preview:{" "}
                        <span class="text-main">#{r().rank}</span> (
                        {Math.round(r().entry.wpm)} wpm) ·
                      </span>
                    )}
                  </Show>
                  <Button
                    variant="text"
                    class="justify-start gap-1.5 p-0 text-xs text-main underline"
                    text="sign in to register your score in our database"
                    onClick={() => showModal("Mt2Sync")}
                  />
                </div>
              }
            >
              <Show
                when={myRank()}
                fallback={
                  <span class="text-xs text-sub">
                    finish a test while signed in to register your personal best
                  </span>
                }
              >
                {(r) => (
                  <span class="text-xs text-sub">
                    your rank <span class="text-main">#{r().rank}</span> ·{" "}
                    <span class="text-text">
                      {Math.round(r().entry.wpm)} wpm
                    </span>{" "}
                    ({r().entry.acc.toFixed(1)}%)
                  </span>
                )}
              </Show>
            </Show>
          </div>
        </div>

        <Button
          variant="button"
          class="px-3 py-2 text-xs"
          fa={{ icon: "fa-sync-alt", spin: loading(), fixedWidth: true }}
          text="refresh"
          disabled={loading()}
          onClick={() => setRefreshTick((t) => t + 1)}
        />
      </div>

      {/* Filters: Mode/Length + Keyboard Category */}
      <div class="flex flex-col gap-2.5">
        <div class="flex flex-wrap items-center gap-1 rounded-(--roundness) bg-sub-alt px-2 py-1 text-xs">
          <For each={LEADERBOARD_MODES}>
            {(m) => (
              <Button
                variant="text"
                active={modeKey() === m.key}
                class="px-2.5 py-1.5 text-xs"
                text={m.label}
                onClick={() => setModeKey(m.key)}
              />
            )}
          </For>
        </div>

        <div class="flex flex-wrap items-center gap-1 rounded-(--roundness) bg-sub-alt px-2 py-1 text-xs">
          <Button
            variant="text"
            active={category() === "all"}
            class="px-2.5 py-1.5 text-xs"
            text="all keyboards"
            onClick={() => setCategory("all")}
          />
          <For each={FORM_FACTORS}>
            {(ff) => (
              <Button
                variant="text"
                active={category() === ff.id}
                class="px-2.5 py-1.5 text-xs"
                text={ff.shortLabel}
                onClick={() => setCategory(ff.id)}
              />
            )}
          </For>
        </div>
      </div>

      {/* Leaderboard Table */}
      <Show
        when={!loading()}
        fallback={
          <div class="flex justify-center py-12 text-3xl text-sub">
            <LoadingCircle />
          </div>
        }
      >
        <Show
          when={entries().length > 0}
          fallback={
            <div class="rounded-(--roundness) bg-sub-alt px-6 py-12 text-center text-sm text-sub">
              no scores recorded in this category yet — sign in and complete a
              test to claim #1.
            </div>
          }
        >
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left text-xs">
              <thead>
                <tr class="text-sub">
                  <th class="w-10 px-3 py-2 font-normal">#</th>
                  <th class="px-3 py-2 font-normal">name</th>
                  <th class="px-3 py-2 font-normal">keyboard</th>
                  <th class="px-3 py-2 font-normal">switches</th>
                  <th class="px-3 py-2 font-normal">layout</th>
                  <th class="px-3 py-2 text-right font-normal">wpm</th>
                  <th class="px-3 py-2 text-right font-normal">raw</th>
                  <th class="px-3 py-2 text-right font-normal">acc</th>
                  <th class="px-3 py-2 text-right font-normal">cons</th>
                  <th class="px-3 py-2 text-right font-normal">date</th>
                </tr>
              </thead>
              <tbody>
                <For each={entries()}>
                  {(entry, idx) => {
                    const isLocal = () => entry.isLocalPreview === true;
                    const isMe = () =>
                      isLocal() || syncUser()?.uid === entry.uid;
                    return (
                      <tr
                        class={cn(
                          "transition-colors hover:bg-sub-alt",
                          isLocal()
                            ? "border border-dashed border-main/40 bg-sub-alt/70"
                            : isMe()
                              ? "bg-sub-alt ring-1 ring-main/40"
                              : idx() % 2 === 0
                                ? "bg-sub-alt/50"
                                : "",
                        )}
                      >
                        <td class="px-3 py-2.5 font-mono">
                          <Show
                            when={idx() === 0 && !isLocal()}
                            fallback={<span class="text-sub">{idx() + 1}</span>}
                          >
                            <span class="text-main">
                              <Fa icon="fa-crown" />
                            </span>
                          </Show>
                        </td>
                        <td class="px-3 py-2.5 text-sm text-text">
                          <span class="inline-flex items-center gap-2">
                            <span>{entry.displayName}</span>
                            <Show when={isLocal()}>
                              <span class="rounded bg-bg px-1.5 py-0.5 text-[0.65rem] text-sub">
                                local · not registered
                              </span>
                            </Show>
                            <Show when={!isLocal() && isMe()}>
                              <span class="rounded bg-bg px-1.5 py-0.5 text-[0.65rem] text-main">
                                you
                              </span>
                            </Show>
                          </span>
                        </td>
                        <td class="px-3 py-2.5 whitespace-nowrap">
                          <Show
                            when={
                              entry.keyboardName.length > 0 &&
                              entry.keyboardName !== "default"
                            }
                            fallback={<span class="text-sub">—</span>}
                          >
                            <span class="text-sub">
                              <Show when={entry.keyboardBrand.length > 0}>
                                {`${entry.keyboardBrand} → `}
                              </Show>
                            </span>
                            <span class="text-text">{entry.keyboardName}</span>
                            <span class="ml-1.5 text-[0.65rem] text-sub">
                              ({getFormFactorInfo(entry.formFactor).shortLabel})
                            </span>
                          </Show>
                        </td>
                        <td class="px-3 py-2.5 whitespace-nowrap">
                          <Show
                            when={entry.switchName !== "—"}
                            fallback={<span class="text-sub">—</span>}
                          >
                            <span class="inline-flex items-center gap-1.5 text-sub">
                              <span
                                class="h-2.5 w-2.5 shrink-0 rounded-full border border-bg/40"
                                style={{
                                  "background-color": entry.switchColor,
                                }}
                              ></span>
                              <span>{entry.switchName}</span>
                            </span>
                          </Show>
                        </td>
                        <td class="px-3 py-2.5 text-sub">
                          {entry.layout.replace("_", "-")}
                        </td>
                        <td class="px-3 py-2.5 text-right text-sm font-medium text-main">
                          {entry.wpm.toFixed(1)}
                        </td>
                        <td class="px-3 py-2.5 text-right text-sub">
                          {entry.rawWpm.toFixed(1)}
                        </td>
                        <td class="px-3 py-2.5 text-right text-text">
                          {entry.acc.toFixed(1)}%
                        </td>
                        <td class="px-3 py-2.5 text-right text-sub">
                          {entry.consistency.toFixed(0)}%
                        </td>
                        <td class="px-3 py-2.5 text-right whitespace-nowrap text-sub">
                          {format(entry.timestamp, "dd MMM yyyy")}
                        </td>
                      </tr>
                    );
                  }}
                </For>
              </tbody>
            </table>
          </div>
        </Show>
      </Show>
    </div>
  );
}
