import { JSXElement, Show } from "solid-js";

import { getRoutePage } from "../../../states/router";
import { isFocusMode } from "../../../states/test";
import { restartTest } from "../../../test/test-logic";
import { cn } from "../../../utils/cn";
import { Button } from "../../common/Button";
import { Mt2Sparkles } from "../../mt2/Mt2Sparkles";

export function Nav(): JSXElement {
  const buttonClass = () =>
    cn("aspect-square", {
      "opacity-(--nav-focus-opacity)": isFocusMode(),
    });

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
    </nav>
  );
}
