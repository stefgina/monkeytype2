import { JSXElement, onMount, Show } from "solid-js";

import { createEffectOn } from "../../../hooks/effects";
import {
  initMt2CloudSync,
  lastSyncedAt,
  syncStatus,
  syncUser,
} from "../../../mt2/cloud-sync";
import { reconcileAllLeaderboardEntries } from "../../../mt2/leaderboard";
import { showModal } from "../../../states/modals";
import { getRoutePage } from "../../../states/router";
import { isFocusMode } from "../../../states/test";
import { restartTest } from "../../../test/test-logic";
import { cn } from "../../../utils/cn";
import { Button } from "../../common/Button";
import { Mt2Sparkles } from "../../mt2/Mt2Sparkles";

export function Nav(): JSXElement {
  onMount(() => {
    initMt2CloudSync();
  });

  createEffectOn(
    () => [syncUser()?.uid, lastSyncedAt()] as const,
    ([uid, synced]) => {
      if (uid !== undefined && synced !== null) {
        void reconcileAllLeaderboardEntries();
      }
    },
  );

  const buttonClass = () =>
    cn("aspect-square", {
      "opacity-(--nav-focus-opacity)": isFocusMode(),
    });

  const shortUserLabel = () => {
    const u = syncUser();
    if (u === null) return "";
    if (u.displayName !== null && u.displayName.trim().length > 0) {
      return u.displayName.trim().split(" ")[0] ?? u.displayName.trim();
    }
    if (u.email !== null && u.email.length > 0) {
      return u.email.split("@")[0] ?? u.email;
    }
    return "synced";
  };

  return (
    <nav class={cn("z-5 flex w-full items-center gap-1 md:gap-2")}>
      <div class="flex items-center gap-1 md:gap-2">
        <Button
          variant="text"
          fa={{
            icon: "fa-keyboard",
            fixedWidth: true,
          }}
          to="/"
          class={buttonClass()}
          dataset={{
            "data-nav-item": "test",
          }}
          onClick={() => {
            if (getRoutePage() === "test") void restartTest();
          }}
        />
        <div class="relative inline-flex">
          <Button
            variant="text"
            fa={{
              icon: "fa-chart-bar",
              fixedWidth: true,
            }}
            to="/account"
            class={buttonClass()}
            balloon={{
              text: "Stats & Keyboards (Alt+2)",
              position: "down",
            }}
            dataset={{
              "data-nav-item": "stats",
            }}
          />
          <Show when={!isFocusMode()}>
            <Mt2Sparkles />
          </Show>
        </div>
        <Button
          variant="text"
          fa={{
            icon: "fa-crown",
            fixedWidth: true,
          }}
          class={buttonClass()}
          balloon={{
            text: "Leaderboards",
            position: "down",
          }}
          dataset={{
            "data-nav-item": "leaderboards",
          }}
          to="/leaderboards"
        />
        <Button
          variant="text"
          fa={{
            icon: "fa-info",
            fixedWidth: true,
          }}
          class={buttonClass()}
          dataset={{
            "data-nav-item": "about",
          }}
          to="/about"
        />
        <Button
          variant="text"
          fa={{
            icon: "fa-cog",
            fixedWidth: true,
          }}
          class={buttonClass()}
          to="/settings"
          dataset={{
            "data-nav-item": "settings",
          }}
        />
      </div>

      <div class="ml-auto">
        <Show
          when={syncUser() !== null}
          fallback={
            <Button
              variant="text"
              fa={{
                icon: "fa-user",
                variant: "regular",
                fixedWidth: true,
              }}
              class={buttonClass()}
              balloon={{
                text: "Sign in to sync",
                position: "down",
              }}
              dataset={{
                "data-nav-item": "sync",
              }}
              onClick={() => showModal("Mt2Sync")}
            />
          }
        >
          <Button
            variant="text"
            fa={{
              icon: "fa-user",
              fixedWidth: true,
            }}
            text={shortUserLabel()}
            class={cn("gap-2 px-2 py-1 text-xs", {
              "opacity-(--nav-focus-opacity)": isFocusMode(),
            })}
            balloon={{
              text:
                syncStatus() === "syncing"
                  ? "Syncing..."
                  : "Account synced across machines",
              position: "down",
            }}
            dataset={{
              "data-nav-item": "sync",
            }}
            onClick={() => showModal("Mt2Sync")}
          />
        </Show>
      </div>
    </nav>
  );
}
