import { Link } from "@tanstack/solid-router";
import { JSXElement } from "solid-js";

import { hideModal } from "../../states/modals";
import { AnimatedModal } from "../common/AnimatedModal";
import { Button } from "../common/Button";

export function ContactModal(): JSXElement {
  const buttonClass = "gap-4 text-md p-4 text-lg justify-start";

  return (
    <AnimatedModal id="Contact" modalClass="max-w-4xl" title="Contact">
      <div>
        <strong class="text-text">monkeytype2</strong> is maintained by{" "}
        <a
          href="https://github.com/stefgina"
          target="_blank"
          rel="noopener noreferrer"
          class="text-main underline"
        >
          Stefanos Ginargyros (@stefgina)
        </a>{" "}
        as an independent GPL-3.0 fork of Monkeytype.
        <br />
        <br />
        Reach out via GitHub for questions, feedback, feature requests, or bug
        reports. You can manage your local account, keyboard setups, and stats
        on the{" "}
        <Link
          to="/account"
          onClick={() => {
            hideModal("Contact");
          }}
        >
          account
        </Link>{" "}
        page.
      </div>
      <div class="mt-4 grid gap-4 md:grid-cols-2">
        <Button
          variant="button"
          href="https://www.linkedin.com/in/stefanos-gin/"
          fa={{
            variant: "brand",
            icon: "fa-linkedin",
            fixedWidth: true,
          }}
          text="LinkedIn (Stefanos Ginargyros)"
          class={buttonClass}
        />
        <Button
          variant="button"
          href="https://github.com/stefgina"
          text="GitHub Profile (@stefgina)"
          class={buttonClass}
          fa={{
            variant: "brand",
            icon: "fa-github",
            fixedWidth: true,
          }}
        />
        <Button
          variant="button"
          href="https://github.com/stefgina?tab=repositories"
          fa={{
            icon: "fa-code-branch",
            fixedWidth: true,
          }}
          text="Repositories & Source"
          class={buttonClass}
        />
        <Button
          variant="button"
          href="https://github.com/monkeytypegame/monkeytype"
          fa={{
            icon: "fa-balance-scale",
            fixedWidth: true,
          }}
          text="Upstream Monkeytype (GPL-3.0)"
          class={buttonClass}
        />
      </div>
    </AnimatedModal>
  );
}
