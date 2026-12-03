import {
  createEffect,
  createMemo,
  createSignal,
  For,
  JSXElement,
  Show,
} from "solid-js";

import type {
  KeyboardFormFactor,
  KeyboardSetup,
  Mt2LayoutId,
} from "../../mt2/types";

import { setConfig } from "../../config/setters";
import { getConfig } from "../../config/store";
import {
  FORM_FACTORS,
  getFormFactorInfo,
  getSwitchById,
  KEYBOARD_BRANDS,
  KEYBOARD_PRESETS,
  type KeyboardPreset,
  MAX_KEYBOARD_NAME_LENGTH,
  SWITCH_COLORS,
  SWITCH_OPTIONS,
} from "../../mt2/keyboard-db";
import { MT2_LAYOUT_LIST } from "../../mt2/layouts";
import { keyboardModalMode, setKeyboardModalMode } from "../../mt2/modal-state";
import {
  addKeyboard,
  deleteKeyboard,
  mt2Account,
  setActiveKeyboard,
  updateKeyboard,
} from "../../mt2/store";
import { hideModal, isModalOpen } from "../../states/modals";
import { showNoticeNotification } from "../../states/notifications";
import { cn } from "../../utils/cn";
import { AnimatedModal } from "../common/AnimatedModal";
import { Button } from "../common/Button";
import { Fa } from "../common/Fa";

export function KeyboardSetupModal(): JSXElement {
  const [selectedIndex, setSelectedIndex] = createSignal(0);
  const [editingId, setEditingId] = createSignal<string | null>(null);

  const [brand, setBrand] = createSignal("Kinesis");
  const [name, setName] = createSignal("");
  const [formFactor, setFormFactor] =
    createSignal<KeyboardFormFactor>("staggered");
  const [switchId, setSwitchId] = createSignal("gateron_brown");
  const [switchName, setSwitchName] = createSignal("Gateron Brown");
  const [switchColor, setSwitchColor] = createSignal("#996642");
  const [layout, setLayout] = createSignal<Mt2LayoutId>("qwerty");
  const [presetQuery, setPresetQuery] = createSignal("");
  const [switchQuery, setSwitchQuery] = createSignal("");

  let containerRef: HTMLDivElement | undefined;
  let nameInputRef: HTMLInputElement | undefined;

  const filteredPresets = createMemo(() => {
    const q = presetQuery().trim().toLowerCase();
    if (!q) return KEYBOARD_PRESETS;
    return KEYBOARD_PRESETS.filter(
      (p) =>
        p.brand.toLowerCase().includes(q) ||
        p.displayName.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        getFormFactorInfo(p.formFactor).shortLabel.includes(q),
    );
  });

  const filteredSwitches = createMemo(() => {
    const q = switchQuery().trim().toLowerCase();
    if (!q) return SWITCH_OPTIONS;
    return SWITCH_OPTIONS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q),
    );
  });

  const modelsForBrand = createMemo(() => {
    const b = brand().trim().toLowerCase();
    const list = b
      ? KEYBOARD_PRESETS.filter((p) => p.brand.toLowerCase() === b)
      : KEYBOARD_PRESETS;
    return list.length > 0 ? list : KEYBOARD_PRESETS;
  });

  const resetForm = (): void => {
    setEditingId(null);
    setBrand("Custom");
    setName("");
    setFormFactor("staggered");
    setSwitchId("gateron_brown");
    setSwitchName("Gateron Brown");
    setSwitchColor("#996642");
    setLayout("qwerty");
    setPresetQuery("");
    setSwitchQuery("");
  };

  const openEditForm = (kb: KeyboardSetup): void => {
    setEditingId(kb.id);
    setBrand(kb.brand);
    setName(kb.name);
    setFormFactor(kb.formFactor);
    setSwitchId(kb.switchId);
    setSwitchName(kb.switchName);
    setSwitchColor(kb.switchColor);
    setLayout(kb.defaultLayout);
    setSwitchQuery("");
    setKeyboardModalMode("add");
    queueMicrotask(() => nameInputRef?.focus());
  };

  const applyPreset = (preset: KeyboardPreset): void => {
    const sw = getSwitchById(preset.defaultSwitchId);
    setBrand(preset.brand);
    setName(preset.displayName);
    setFormFactor(preset.formFactor);
    setSwitchId(sw.id);
    setSwitchName(sw.name);
    setSwitchColor(sw.color);
    setLayout(preset.defaultLayout);
  };

  createEffect(() => {
    if (!isModalOpen("KeyboardSetup")) return;
    if (keyboardModalMode() === "list") {
      setEditingId(null);
      const idx = mt2Account.keyboards.findIndex(
        (k) => k.id === mt2Account.activeKeyboardId,
      );
      setSelectedIndex(idx >= 0 ? idx : 0);
      queueMicrotask(() => containerRef?.focus({ preventScroll: true }));
    } else {
      queueMicrotask(() => nameInputRef?.focus());
    }
  });

  const syncKeymapLayout = (layoutId: Mt2LayoutId): void => {
    const def = MT2_LAYOUT_LIST.find((l) => l.id === layoutId);
    if (def) {
      setConfig(
        "keymapLayout",
        def.monkeytypeKeymapName as typeof getConfig.keymapLayout,
      );
    }
  };

  const autoSaveIfEditing = (
    patch: Partial<
      Pick<
        KeyboardSetup,
        | "name"
        | "brand"
        | "formFactor"
        | "switchId"
        | "switchName"
        | "switchColor"
        | "defaultLayout"
      >
    >,
  ): void => {
    const target = editingId();
    if (target === null) return;
    updateKeyboard(target, patch);
    if (target === mt2Account.activeKeyboardId && patch.defaultLayout) {
      syncKeymapLayout(patch.defaultLayout);
    }
  };

  const handleSelectKeyboard = (id: string): void => {
    setActiveKeyboard(id);
    const kb = mt2Account.keyboards.find((k) => k.id === id);
    if (kb) {
      syncKeymapLayout(kb.defaultLayout);
      showNoticeNotification(`${kb.brand} → ${kb.name}`, { durationMs: 1400 });
    }
  };

  const handleAddKeyboard = (e: Event): void => {
    e.preventDefault();
    if (editingId() !== null) {
      resetForm();
      setKeyboardModalMode("list");
      return;
    }

    const trimmed = name().trim().slice(0, MAX_KEYBOARD_NAME_LENGTH);
    if (!trimmed) {
      showNoticeNotification("enter a keyboard model name");
      return;
    }

    const created = addKeyboard({
      name: trimmed,
      brand: brand(),
      formFactor: formFactor(),
      switchId: switchId(),
      switchName: switchName(),
      switchColor: switchColor(),
      defaultLayout: layout(),
    });
    if (created) {
      syncKeymapLayout(created.defaultLayout);
      showNoticeNotification(`added ${created.brand} → ${created.name}`, {
        durationMs: 1600,
      });
      resetForm();
      hideModal("KeyboardSetup");
    }
  };

  const handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    const isInput =
      target !== null &&
      (target.tagName === "INPUT" ||
        target.tagName === "SELECT" ||
        target.tagName === "TEXTAREA");

    if (isInput) {
      if (e.key === "Escape") {
        e.preventDefault();
        resetForm();
        setKeyboardModalMode("list");
        containerRef?.focus({ preventScroll: true });
      }
      return;
    }

    if (keyboardModalMode() !== "list") return;

    const listLen = mt2Account.keyboards.length;
    if (e.key === "ArrowDown" || e.key === "j") {
      e.preventDefault();
      if (listLen > 0) setSelectedIndex((prev) => (prev + 1) % listLen);
    } else if (e.key === "ArrowUp" || e.key === "k") {
      e.preventDefault();
      if (listLen > 0) {
        setSelectedIndex((prev) => (prev - 1 + listLen) % listLen);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const kb = mt2Account.keyboards[selectedIndex()];
      if (kb) handleSelectKeyboard(kb.id);
    } else if (e.key === "e") {
      e.preventDefault();
      const kb = mt2Account.keyboards[selectedIndex()];
      if (kb) openEditForm(kb);
    } else if (e.key === "n" || e.key === "+") {
      e.preventDefault();
      resetForm();
      setKeyboardModalMode("add");
    }
  };

  return (
    <AnimatedModal id="KeyboardSetup" modalClass="max-w-xl">
      <div
        ref={(el) => (containerRef = el)}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        class="flex flex-col gap-4 focus:outline-none"
      >
        {/* List View */}
        <Show when={keyboardModalMode() === "list"}>
          <div class="text-2xl text-sub">keyboards</div>

          <div class="flex flex-col gap-1">
            <For each={mt2Account.keyboards}>
              {(kb, idx) => {
                const isActive = () => kb.id === mt2Account.activeKeyboardId;
                const isFocused = () => selectedIndex() === idx();

                return (
                  <div
                    role="button"
                    tabIndex={0}
                    onMouseEnter={() => setSelectedIndex(idx())}
                    onClick={() => handleSelectKeyboard(kb.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectKeyboard(kb.id);
                      }
                    }}
                    class={cn(
                      "flex cursor-pointer items-center gap-3 rounded-(--roundness) px-3 py-2.5 transition-colors duration-125 select-none focus:outline-none",
                      isFocused()
                        ? "bg-text text-bg"
                        : "bg-sub-alt/50 text-text",
                    )}
                  >
                    <span
                      class={cn(
                        "h-3.5 w-3.5 shrink-0 rounded-full border-2 transition-colors",
                        isActive()
                          ? "border-main bg-main"
                          : isFocused()
                            ? "border-bg/60 bg-transparent"
                            : "border-sub/60 bg-transparent",
                      )}
                    ></span>

                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex items-center gap-1.5 truncate text-sm">
                        <span
                          class={cn(isFocused() ? "text-bg/75" : "text-sub")}
                        >
                          {kb.brand}
                        </span>
                        <span
                          class={cn(
                            "text-[0.65rem]",
                            isFocused() ? "text-bg/60" : "text-sub/60",
                          )}
                        >
                          →
                        </span>
                        <span
                          class={cn(
                            "truncate font-medium",
                            isFocused() ? "text-bg" : "text-text",
                          )}
                        >
                          {kb.name}
                        </span>
                      </div>
                      <div
                        class={cn(
                          "flex items-center gap-1.5 truncate text-xs",
                          isFocused() ? "text-bg/75" : "text-sub",
                        )}
                      >
                        <span>
                          {getFormFactorInfo(kb.formFactor).shortLabel}
                        </span>
                        <span>·</span>
                        <span>{kb.defaultLayout.replace("_", "-")}</span>
                        <span>·</span>
                        <span
                          class="inline-block h-2 w-2 shrink-0 rounded-full border border-bg/30"
                          style={{ "background-color": kb.switchColor }}
                        ></span>
                        <span class="truncate">{kb.switchName}</span>
                      </div>
                    </div>

                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`Edit ${kb.brand} ${kb.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditForm(kb);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          openEditForm(kb);
                        }
                      }}
                      class={cn(
                        "grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-(--roundness) transition-colors focus:outline-none",
                        isFocused()
                          ? "text-bg hover:bg-bg hover:text-text"
                          : "text-sub hover:bg-bg hover:text-text",
                      )}
                    >
                      <Fa icon="fa-pen" class="text-xs" />
                    </div>
                  </div>
                );
              }}
            </For>
          </div>

          <Button
            variant="button"
            class="h-10 w-full justify-center"
            fa={{ icon: "fa-plus" }}
            balloon={{ text: "Add keyboard (n)", position: "up" }}
            onClick={() => {
              resetForm();
              setKeyboardModalMode("add");
            }}
          />
        </Show>

        {/* Add / Edit View */}
        <Show when={keyboardModalMode() === "add"}>
          <form onSubmit={handleAddKeyboard} class="flex flex-col gap-4">
            <div class="flex flex-col gap-1">
              <div class="flex items-center justify-between">
                <Button
                  variant="text"
                  class="-ml-1 p-1 text-sm"
                  fa={{ icon: "fa-chevron-left" }}
                  balloon={{ text: "Back", position: "right" }}
                  onClick={() => {
                    resetForm();
                    setKeyboardModalMode("list");
                  }}
                />
                <Show
                  when={editingId() !== null && mt2Account.keyboards.length > 1}
                >
                  <Button
                    variant="text"
                    class="p-1 text-xs hover:text-error"
                    fa={{ icon: "fa-trash", fixedWidth: true }}
                    text="delete"
                    onClick={() => {
                      const target = editingId();
                      if (target !== null && target.length > 0) {
                        deleteKeyboard(target);
                        showNoticeNotification("keyboard removed");
                        resetForm();
                        setKeyboardModalMode("list");
                      }
                    }}
                  />
                </Show>
              </div>
              <div class="flex items-baseline justify-between">
                <div class="text-2xl text-sub">
                  {editingId() !== null ? "edit keyboard" : "new keyboard"}
                </div>
                <Show when={editingId() !== null}>
                  <span class="text-xs text-sub">auto-saved</span>
                </Show>
              </div>
            </div>

            {/* Quick presets from full catalog (when creating a new keyboard) */}
            <Show when={editingId() === null}>
              <div class="flex flex-col gap-2">
                <div class="flex items-center justify-between text-xs text-sub">
                  <span>presets ({filteredPresets().length})</span>
                  <input
                    type="text"
                    value={presetQuery()}
                    onInput={(e) => setPresetQuery(e.currentTarget.value)}
                    placeholder="search brand or model..."
                    class="w-44 rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none focus:ring-1 focus:ring-main"
                  />
                </div>
                <div class="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-(--roundness) bg-sub-alt/40 p-2">
                  <For each={filteredPresets()}>
                    {(preset) => {
                      const sw = getSwitchById(preset.defaultSwitchId);
                      return (
                        <Button
                          variant="button"
                          class="gap-1.5 px-2.5 py-1 text-xs"
                          onClick={() => applyPreset(preset)}
                        >
                          <span
                            class="h-2 w-2 shrink-0 rounded-full border border-bg/40"
                            style={{ "background-color": sw.color }}
                          ></span>
                          <span>
                            {preset.brand} → {preset.displayName}
                          </span>
                        </Button>
                      );
                    }}
                  </For>
                </div>
              </div>
            </Show>

            {/* Brand & Model (searchable list + free custom typing) */}
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="flex flex-col gap-1 text-xs text-sub">
                <span>brand</span>
                <input
                  type="text"
                  list="mt2-brand-list"
                  maxLength={20}
                  value={brand()}
                  onInput={(e) => {
                    const val = e.currentTarget.value;
                    setBrand(val);
                    autoSaveIfEditing({ brand: val });
                  }}
                  placeholder="pick or type brand..."
                  class="rounded-(--roundness) bg-sub-alt px-3 py-2 text-sm text-text outline-none focus:ring-1 focus:ring-main"
                />
                <datalist id="mt2-brand-list">
                  <For each={KEYBOARD_BRANDS}>
                    {(b) => <option value={b}></option>}
                  </For>
                </datalist>
              </label>

              <label class="flex flex-col gap-1 text-xs text-sub">
                <span class="flex items-center justify-between">
                  <span>model</span>
                  <span>
                    {name().length}/{MAX_KEYBOARD_NAME_LENGTH}
                  </span>
                </span>
                <input
                  ref={(el) => (nameInputRef = el)}
                  type="text"
                  list="mt2-model-list"
                  maxLength={MAX_KEYBOARD_NAME_LENGTH}
                  value={name()}
                  onInput={(e) => {
                    const val = e.currentTarget.value.slice(
                      0,
                      MAX_KEYBOARD_NAME_LENGTH,
                    );
                    setName(val);
                    if (val.trim().length > 0) {
                      autoSaveIfEditing({ name: val });
                    }
                  }}
                  placeholder="pick or type model..."
                  class="rounded-(--roundness) bg-sub-alt px-3 py-2 text-sm text-text outline-none focus:ring-1 focus:ring-main"
                />
                <datalist id="mt2-model-list">
                  <For each={modelsForBrand()}>
                    {(p) => <option value={p.displayName}></option>}
                  </For>
                </datalist>
              </label>
            </div>

            {/* Category */}
            <div class="flex flex-col gap-1.5">
              <span class="text-xs text-sub">category</span>
              <div class="flex flex-wrap gap-1.5">
                <For each={FORM_FACTORS}>
                  {(ff) => (
                    <Button
                      variant="button"
                      active={formFactor() === ff.id}
                      class="px-3 py-1.5 text-xs"
                      text={ff.shortLabel}
                      onClick={() => {
                        setFormFactor(ff.id);
                        autoSaveIfEditing({ formFactor: ff.id });
                      }}
                    />
                  )}
                </For>
              </div>
            </div>

            {/* Key Layout */}
            <div class="flex flex-col gap-1.5">
              <span class="text-xs text-sub">layout</span>
              <div class="flex flex-wrap gap-1.5">
                <For each={MT2_LAYOUT_LIST}>
                  {(l) => (
                    <Button
                      variant="button"
                      active={layout() === l.id}
                      class="px-3 py-1.5 text-xs"
                      text={l.label}
                      onClick={() => {
                        setLayout(l.id);
                        autoSaveIfEditing({ defaultLayout: l.id });
                      }}
                    />
                  )}
                </For>
              </div>
            </div>

            {/* Switches (full catalog + discreet custom switch name & color) */}
            <div class="flex flex-col gap-2">
              <div class="flex items-center justify-between gap-2 text-xs text-sub">
                <span>switches ({filteredSwitches().length})</span>
                <input
                  type="text"
                  value={switchQuery()}
                  onInput={(e) => setSwitchQuery(e.currentTarget.value)}
                  placeholder="filter switches..."
                  class="w-36 rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none focus:ring-1 focus:ring-main"
                />
              </div>

              <div class="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto rounded-(--roundness) bg-sub-alt/40 p-2">
                <For each={filteredSwitches()}>
                  {(sw) => (
                    <Button
                      variant="button"
                      active={switchId() === sw.id}
                      class="gap-1.5 px-2.5 py-1 text-xs"
                      onClick={() => {
                        setSwitchId(sw.id);
                        setSwitchName(sw.name);
                        setSwitchColor(sw.color);
                        autoSaveIfEditing({
                          switchId: sw.id,
                          switchName: sw.name,
                          switchColor: sw.color,
                        });
                      }}
                    >
                      <span
                        class="h-2.5 w-2.5 shrink-0 rounded-full border border-bg/40"
                        style={{ "background-color": sw.color }}
                      ></span>
                      <span>{sw.name}</span>
                    </Button>
                  )}
                </For>
              </div>

              {/* Discreet custom switch name + swatch color row */}
              <div class="flex flex-wrap items-center gap-2 rounded-(--roundness) bg-sub-alt/60 px-2.5 py-1.5">
                <span
                  class="h-3 w-3 shrink-0 rounded-full border border-bg/40"
                  style={{ "background-color": switchColor() }}
                ></span>
                <input
                  type="text"
                  maxLength={28}
                  value={switchName()}
                  onInput={(e) => {
                    const val = e.currentTarget.value;
                    setSwitchId("custom");
                    setSwitchName(val);
                    if (val.trim().length > 0) {
                      autoSaveIfEditing({
                        switchId: "custom",
                        switchName: val,
                        switchColor: switchColor(),
                      });
                    }
                  }}
                  placeholder="or type custom switch..."
                  class="min-w-[140px] flex-1 bg-transparent text-xs text-text outline-none placeholder:text-sub/70"
                />
                <div class="flex items-center gap-1">
                  <For each={SWITCH_COLORS}>
                    {(hex) => (
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={`Switch color ${hex}`}
                        onClick={() => {
                          setSwitchColor(hex);
                          autoSaveIfEditing({ switchColor: hex });
                        }}
                        class={cn(
                          "h-3 w-3 cursor-pointer rounded-full border border-bg/40 transition-transform hover:scale-125",
                          switchColor() === hex &&
                            "ring-1 ring-main ring-offset-1 ring-offset-bg",
                        )}
                        style={{ "background-color": hex }}
                      ></div>
                    )}
                  </For>
                </div>
              </div>
            </div>

            <Show when={editingId() === null}>
              <Button
                type="submit"
                variant="button"
                class="w-full py-2.5 text-sm"
                text="add"
              />
            </Show>
          </form>
        </Show>
      </div>
    </AnimatedModal>
  );
}
