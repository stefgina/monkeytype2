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
        <strong class="text-text">monkeytype2</strong> is an ad-free,
        open-source fork of Monkeytype (GNU GPL-3.0), maintained by{" "}
        <a
          href="https://github.com/stefgina"
          target="_blank"
          rel="noopener noreferrer"
          class="text-main underline"
        >
          Stefanos Ginargyros (@stefgina)
        </a>
        .
        <br />
        <br />
        Reach out for questions, feedback, feature requests, or bug reports.
        Your keyboard setups and stats are saved locally in your browser on the{" "}
        <Link
          to="/account"
          onClick={() => {
            hideModal("Contact");
          }}
        >
          stats
        </Link>{" "}
        page.
      </div>
      <div class="mt-4 grid gap-4 md:grid-cols-2">
        <Button
          variant="button"
          href="https://github.com/stefgina"
          text="GitHub (@stefgina)"
          class={buttonClass}
          fa={{
            variant: "brand",
            icon: "fa-github",
            fixedWidth: true,
          }}
        />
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
          href="https://www.instagram.com/tohavasu/"
          fa={{
            variant: "brand",
            icon: "fa-instagram",
            fixedWidth: true,
          }}
          text="Instagram (@tohavasu)"
          class={buttonClass}
        />
        <Button
          variant="button"
          href="https://monkeytype.com"
          fa={{
            icon: "fa-keyboard",
            fixedWidth: true,
          }}
          text="OG Monkeytype"
          class={buttonClass}
        />
      </div>
    </AnimatedModal>
  );
}
