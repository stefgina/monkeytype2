import { JSXElement, Show } from "solid-js";

import { getConfig } from "../../../config/store";
import { isFocusMode } from "../../../states/test";
import { cn } from "../../../utils/cn";
import { Kbd } from "../../common/Kbd";
import { CommandlineHotkey } from "../../core/hotkeys/CommandlineHotkey";
import { QuickRestartHotkey } from "../../core/hotkeys/QuickRestartHotkey";

export function Keytips(): JSXElement {
  return (
    <Show when={getConfig.showKeyTips}>
      <div
        class={cn("mb-8 flex flex-col items-center gap-2 transition-opacity", {
          "opacity-0": isFocusMode(),
        })}
      >
        <div class="flex items-center gap-2">
          <QuickRestartHotkey />
          <span>- restart test</span>
        </div>

        <div class="flex items-center gap-2">
          <CommandlineHotkey />
          <span>- command line</span>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.7rem] text-sub">
          <span class="flex items-center gap-1">
            <Kbd text="alt + k" />
            <span>keyboard</span>
          </span>
          <span class="flex items-center gap-1">
            <Kbd text="alt + m / t" />
            <span>mode / len</span>
          </span>
          <span class="flex items-center gap-1">
            <Kbd text="alt + 1-4" />
            <span>pages</span>
          </span>
        </div>
      </div>
    </Show>
  );
}
