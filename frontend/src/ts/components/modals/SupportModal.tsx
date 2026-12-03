import { JSXElement } from "solid-js";

import { AnimatedModal } from "../common/AnimatedModal";
import { Button } from "../common/Button";
import { Fa } from "../common/Fa";

export function SupportModal(): JSXElement {
  const buttonClass =
    "p-4 flex flex-col text-md h-full justify-center items-center text-center";
  const iconScale = 2;

  return (
    <AnimatedModal
      id="Support"
      title="Support monkeytype2"
      modalClass="max-w-4xl"
    >
      <div>
        <strong class="text-text">monkeytype2</strong> is completely ad-free,
        built and maintained by{" "}
        <a
          href="https://github.com/stefgina"
          target="_blank"
          rel="noopener noreferrer"
          class="text-main underline"
        >
          Stefanos Ginargyros (@stefgina)
        </a>
        , extending the open-source Monkeytype codebase (GNU GPL-3.0) with
        per-keyboard profiles, layout-aware heatmaps, and per-key analytics.{" "}
        <Fa icon="fa-heart" />
      </div>
      <div class="grid grid-cols-1 gap-4 xs:grid-cols-2 md:grid-cols-4">
        <Button
          variant="button"
          href="https://github.com/stefgina"
          fa={{
            variant: "brand",
            icon: "fa-github",
            fixedWidth: true,
            size: iconScale,
          }}
          text="Follow @stefgina"
          class={buttonClass}
        />
        <Button
          variant="button"
          href="https://github.com/stefgina/monkeytype2"
          fa={{
            icon: "fa-star",
            fixedWidth: true,
            size: iconScale,
          }}
          text="Star on GitHub"
          class={buttonClass}
        />
        <Button
          variant="button"
          href="https://www.instagram.com/tohavasu/"
          fa={{
            variant: "brand",
            icon: "fa-instagram",
            fixedWidth: true,
            size: iconScale,
          }}
          text="Instagram (@tohavasu)"
          class={buttonClass}
        />
        <Button
          variant="button"
          href="https://github.com/monkeytypegame/monkeytype"
          fa={{
            icon: "fa-code",
            fixedWidth: true,
            size: iconScale,
          }}
          text="OG Monkeytype"
          class={buttonClass}
        />
      </div>
    </AnimatedModal>
  );
}
