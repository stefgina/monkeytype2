import type { HandSide, Mt2LayoutId } from "./types";

export type LayoutRowKey = {
  key: string;
  hand: "left" | "right";
};

export type Mt2LayoutDefinition = {
  id: Mt2LayoutId;
  label: string;
  shortLabel: string;
  /** Corresponding Monkeytype keymapLayout name for live keymap sync */
  monkeytypeKeymapName: string;
  rows: readonly (readonly LayoutRowKey[])[];
  leftKeys: readonly string[];
  rightKeys: readonly string[];
};

function buildLayout(
  id: Mt2LayoutId,
  label: string,
  shortLabel: string,
  monkeytypeKeymapName: string,
  rawRows: readonly (readonly [string, "left" | "right"][])[],
): Mt2LayoutDefinition {
  const rows: LayoutRowKey[][] = rawRows.map((row) =>
    row.map(([key, hand]) => ({ key, hand })),
  );
  const leftKeys: string[] = [];
  const rightKeys: string[] = [];
  for (const row of rows) {
    for (const item of row) {
      if (item.hand === "left") {
        leftKeys.push(item.key);
      } else {
        rightKeys.push(item.key);
      }
    }
  }
  return {
    id,
    label,
    shortLabel,
    monkeytypeKeymapName,
    rows,
    leftKeys,
    rightKeys,
  };
}

export const MT2_LAYOUTS: Record<Mt2LayoutId, Mt2LayoutDefinition> = {
  qwerty: buildLayout("qwerty", "QWERTY", "QWERTY", "qwerty", [
    [
      ["q", "left"],
      ["w", "left"],
      ["e", "left"],
      ["r", "left"],
      ["t", "left"],
      ["y", "right"],
      ["u", "right"],
      ["i", "right"],
      ["o", "right"],
      ["p", "right"],
    ],
    [
      ["a", "left"],
      ["s", "left"],
      ["d", "left"],
      ["f", "left"],
      ["g", "left"],
      ["h", "right"],
      ["j", "right"],
      ["k", "right"],
      ["l", "right"],
      [";", "right"],
      ["'", "right"],
    ],
    [
      ["z", "left"],
      ["x", "left"],
      ["c", "left"],
      ["v", "left"],
      ["b", "left"],
      ["n", "right"],
      ["m", "right"],
      [",", "right"],
      [".", "right"],
      ["/", "right"],
    ],
  ]),
  colemak: buildLayout("colemak", "Colemak", "Colemak", "colemak", [
    [
      ["q", "left"],
      ["w", "left"],
      ["f", "left"],
      ["p", "left"],
      ["g", "left"],
      ["j", "right"],
      ["l", "right"],
      ["u", "right"],
      ["y", "right"],
      [";", "right"],
    ],
    [
      ["a", "left"],
      ["r", "left"],
      ["s", "left"],
      ["t", "left"],
      ["d", "left"],
      ["h", "right"],
      ["n", "right"],
      ["e", "right"],
      ["i", "right"],
      ["o", "right"],
      ["'", "right"],
    ],
    [
      ["z", "left"],
      ["x", "left"],
      ["c", "left"],
      ["v", "left"],
      ["b", "left"],
      ["k", "right"],
      ["m", "right"],
      [",", "right"],
      [".", "right"],
      ["/", "right"],
    ],
  ]),
  colemak_dh: buildLayout(
    "colemak_dh",
    "Colemak-DH",
    "Colemak-DH",
    "colemak_dh",
    [
      [
        ["q", "left"],
        ["w", "left"],
        ["f", "left"],
        ["p", "left"],
        ["b", "left"],
        ["j", "right"],
        ["l", "right"],
        ["u", "right"],
        ["y", "right"],
        [";", "right"],
      ],
      [
        ["a", "left"],
        ["r", "left"],
        ["s", "left"],
        ["t", "left"],
        ["g", "left"],
        ["m", "right"],
        ["n", "right"],
        ["e", "right"],
        ["i", "right"],
        ["o", "right"],
        ["'", "right"],
      ],
      [
        ["z", "left"],
        ["x", "left"],
        ["c", "left"],
        ["d", "left"],
        ["v", "left"],
        ["k", "right"],
        ["h", "right"],
        [",", "right"],
        [".", "right"],
        ["/", "right"],
      ],
    ],
  ),
  dvorak: buildLayout("dvorak", "Dvorak", "Dvorak", "dvorak", [
    [
      ["'", "left"],
      [",", "left"],
      [".", "left"],
      ["p", "left"],
      ["y", "left"],
      ["f", "right"],
      ["g", "right"],
      ["c", "right"],
      ["r", "right"],
      ["l", "right"],
      ["/", "right"],
    ],
    [
      ["a", "left"],
      ["o", "left"],
      ["e", "left"],
      ["u", "left"],
      ["i", "left"],
      ["d", "right"],
      ["h", "right"],
      ["t", "right"],
      ["n", "right"],
      ["s", "right"],
      ["-", "right"],
    ],
    [
      [";", "left"],
      ["q", "left"],
      ["j", "left"],
      ["k", "left"],
      ["x", "left"],
      ["b", "right"],
      ["m", "right"],
      ["w", "right"],
      ["v", "right"],
      ["z", "right"],
    ],
  ]),
  workman: buildLayout("workman", "Workman", "Workman", "workman", [
    [
      ["q", "left"],
      ["d", "left"],
      ["r", "left"],
      ["w", "left"],
      ["b", "left"],
      ["j", "right"],
      ["f", "right"],
      ["u", "right"],
      ["p", "right"],
      [";", "right"],
    ],
    [
      ["a", "left"],
      ["s", "left"],
      ["h", "left"],
      ["t", "left"],
      ["g", "left"],
      ["y", "right"],
      ["n", "right"],
      ["e", "right"],
      ["o", "right"],
      ["i", "right"],
      ["'", "right"],
    ],
    [
      ["z", "left"],
      ["x", "left"],
      ["m", "left"],
      ["c", "left"],
      ["v", "left"],
      ["k", "right"],
      ["l", "right"],
      [",", "right"],
      [".", "right"],
      ["/", "right"],
    ],
  ]),
  azerty: buildLayout("azerty", "AZERTY", "AZERTY", "azerty", [
    [
      ["a", "left"],
      ["z", "left"],
      ["e", "left"],
      ["r", "left"],
      ["t", "left"],
      ["y", "right"],
      ["u", "right"],
      ["i", "right"],
      ["o", "right"],
      ["p", "right"],
    ],
    [
      ["q", "left"],
      ["s", "left"],
      ["d", "left"],
      ["f", "left"],
      ["g", "left"],
      ["h", "right"],
      ["j", "right"],
      ["k", "right"],
      ["l", "right"],
      ["m", "right"],
    ],
    [
      ["w", "left"],
      ["x", "left"],
      ["c", "left"],
      ["v", "left"],
      ["b", "left"],
      ["n", "right"],
      [",", "right"],
      [";", "right"],
      [":", "right"],
      ["!", "right"],
    ],
  ]),
  qwertz: buildLayout("qwertz", "QWERTZ", "QWERTZ", "qwertz", [
    [
      ["q", "left"],
      ["w", "left"],
      ["e", "left"],
      ["r", "left"],
      ["t", "left"],
      ["z", "right"],
      ["u", "right"],
      ["i", "right"],
      ["o", "right"],
      ["p", "right"],
    ],
    [
      ["a", "left"],
      ["s", "left"],
      ["d", "left"],
      ["f", "left"],
      ["g", "left"],
      ["h", "right"],
      ["j", "right"],
      ["k", "right"],
      ["l", "right"],
      [";", "right"],
      ["'", "right"],
    ],
    [
      ["y", "left"],
      ["x", "left"],
      ["c", "left"],
      ["v", "left"],
      ["b", "left"],
      ["n", "right"],
      ["m", "right"],
      [",", "right"],
      [".", "right"],
      ["-", "right"],
    ],
  ]),
};

export const MT2_LAYOUT_LIST: readonly Mt2LayoutDefinition[] = [
  MT2_LAYOUTS.qwerty,
  MT2_LAYOUTS.colemak,
  MT2_LAYOUTS.colemak_dh,
  MT2_LAYOUTS.dvorak,
  MT2_LAYOUTS.workman,
  MT2_LAYOUTS.azerty,
  MT2_LAYOUTS.qwertz,
];

export function getMt2Layout(layoutId: Mt2LayoutId): Mt2LayoutDefinition {
  return MT2_LAYOUTS[layoutId] ?? MT2_LAYOUTS.qwerty;
}

export function getHandForKey(
  key: string,
  layoutId: Mt2LayoutId = "qwerty",
): HandSide | null {
  const lower = key.toLowerCase();
  if (lower === " ") return "thumb";
  const layout = getMt2Layout(layoutId);
  if (layout.leftKeys.includes(lower)) return "left";
  if (layout.rightKeys.includes(lower)) return "right";
  return null;
}
