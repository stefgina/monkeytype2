import { createSignal } from "solid-js";

import { showModal } from "../states/modals";
import { markKeyboardDiscovered } from "./stats-discovery";

export type KeyboardModalMode = "list" | "add";

const [keyboardModalMode, setKeyboardModalMode] =
  createSignal<KeyboardModalMode>("list");

export { keyboardModalMode, setKeyboardModalMode };

export function openKeyboardSetupModal(mode: KeyboardModalMode = "list"): void {
  markKeyboardDiscovered();
  setKeyboardModalMode(mode);
  showModal("KeyboardSetup");
}
