import { JSXElement, onMount, Show } from "solid-js";

import {
  initMt2CloudSync,
  syncStatus,
  syncUser,
} from "../../../mt2/cloud-sync";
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

      <div class="ml-auto">
        <Show
          when={syncUser() !== null}
          fallback={
            <Button
              variant="text"
              fa={{
                icon: "fa-cloud",
                fixedWidth: true,
              }}
              class={buttonClass()}
              balloon={{
                text: "Sync across machines",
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
            class={cn("flex items-center gap-1.5 px-2 py-1 text-xs", {
              "opacity-(--nav-focus-opacity)": isFocusMode(),
            })}
            balloon={{
              text:
                syncStatus() === "syncing"
                  ? "Syncing..."
                  : "Synced across machines",
              position: "down",
            }}
            dataset={{
              "data-nav-item": "sync",
            }}
            onClick={() => showModal("Mt2Sync")}
          >
            <span
              class={cn(
                "inline-block h-2 w-2 rounded-full bg-[#a855f7]",
                syncStatus() === "syncing" && "animate-pulse",
              )}
            ></span>
            <span>{shortUserLabel()}</span>
          </Button>
        </Show>
      </div>
    </nav>
  );
}
