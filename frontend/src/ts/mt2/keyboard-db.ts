import type { KeyboardFormFactor, Mt2LayoutId } from "./types";

export const MAX_KEYBOARD_NAME_LENGTH = 24;

export type SwitchCategory =
  | "linear"
  | "tactile"
  | "clicky"
  | "low-profile"
  | "magnetic";

export type SwitchDefinition = {
  id: string;
  name: string;
  category: SwitchCategory;
  color: string;
};

export type FormFactorDefinition = {
  id: KeyboardFormFactor;
  label: string;
  shortLabel: string;
  description: string;
};

export type KeyboardPreset = {
  id: string;
  brand: string;
  model: string;
  /** Short model name (<= MAX_KEYBOARD_NAME_LENGTH chars) */
  displayName: string;
  formFactor: KeyboardFormFactor;
  defaultSwitchId: string;
  defaultLayout: Mt2LayoutId;
};

export const FORM_FACTORS: readonly FormFactorDefinition[] = [
  {
    id: "staggered",
    label: "Standard Staggered",
    shortLabel: "staggered",
    description: "Classic ANSI/ISO row-staggered laptop or mechanical board",
  },
  {
    id: "split_columnar",
    label: "Split Columnar / Contoured",
    shortLabel: "split columnar",
    description:
      "Two halves with column stagger & thumb clusters (Advantage 360, Corne, Voyager)",
  },
  {
    id: "split_staggered",
    label: "Split Staggered",
    shortLabel: "split staggered",
    description: "Two row-staggered halves with split spacebar (Raise 2, Q11)",
  },
  {
    id: "ortholinear",
    label: "Ortholinear Grid",
    shortLabel: "ortholinear",
    description:
      "Straight vertical & horizontal grid with zero stagger (Planck, Preonic)",
  },
  {
    id: "alice",
    label: "Alice / Arisu",
    shortLabel: "alice",
    description:
      "Ergonomic angled unibody split with split spacebar (Q8, Maja)",
  },
] as const;

export const SWITCH_COLORS: readonly string[] = [
  "#d94854", // red
  "#996642", // brown
  "#3b82d6", // blue
  "#e2b714", // yellow
  "#52555e", // black
  "#9366d6", // purple
  "#3cb39b", // teal / jade
  "#ec84ad", // pink
  "#f07d24", // orange
  "#d6c4a8", // cream / panda
  "#d8dce0", // white
  "#9ca3af", // silver / scissor
] as const;

export const SWITCH_OPTIONS: readonly SwitchDefinition[] = [
  // Linear
  {
    id: "cherry_red",
    name: "Cherry MX Red",
    category: "linear",
    color: "#d94854",
  },
  {
    id: "cherry_black",
    name: "Cherry MX Black",
    category: "linear",
    color: "#52555e",
  },
  {
    id: "cherry_silent_red",
    name: "Cherry MX Silent Red",
    category: "linear",
    color: "#e07b84",
  },
  {
    id: "cherry_silver",
    name: "Cherry MX Speed Silver",
    category: "linear",
    color: "#b5bcc7",
  },
  {
    id: "gateron_yellow",
    name: "Gateron Yellow",
    category: "linear",
    color: "#e2b714",
  },
  {
    id: "gateron_milky_yellow",
    name: "Gateron Milky Yellow",
    category: "linear",
    color: "#ebd374",
  },
  {
    id: "gateron_oil_king",
    name: "Gateron Oil King",
    category: "linear",
    color: "#3d4049",
  },
  {
    id: "gateron_red",
    name: "Gateron Red",
    category: "linear",
    color: "#d64550",
  },
  {
    id: "gateron_ink_black",
    name: "Gateron Black Ink v2",
    category: "linear",
    color: "#363840",
  },
  {
    id: "gateron_cream_soda",
    name: "Gateron Cream Soda",
    category: "linear",
    color: "#e8cfa8",
  },
  { id: "kailh_red", name: "Kailh Red", category: "linear", color: "#cf4242" },
  {
    id: "kailh_box_red",
    name: "Kailh Box Red",
    category: "linear",
    color: "#d94c4c",
  },
  {
    id: "kailh_silent_pink",
    name: "Kailh Silent Pink",
    category: "linear",
    color: "#ec84ad",
  },
  {
    id: "alpaca",
    name: "Alpaca v2 Linear",
    category: "linear",
    color: "#e89ab5",
  },
  {
    id: "tangerine",
    name: "C3 Tangerine",
    category: "linear",
    color: "#f07d24",
  },
  {
    id: "nk_cream",
    name: "NovelKeys Cream",
    category: "linear",
    color: "#e5d7be",
  },
  {
    id: "akko_cream_yellow",
    name: "Akko Cream Yellow",
    category: "linear",
    color: "#e8c84a",
  },
  {
    id: "hmx_xinhai",
    name: "HMX Xinhai",
    category: "linear",
    color: "#4e80c8",
  },
  {
    id: "durock_pom",
    name: "Durock POM Linear",
    category: "linear",
    color: "#484b54",
  },
  {
    id: "ktt_kang_white",
    name: "KTT Kang White",
    category: "linear",
    color: "#dadde2",
  },
  { id: "morandi", name: "WS Morandi", category: "linear", color: "#c9c4be" },

  // Tactile
  {
    id: "gateron_brown",
    name: "Gateron Brown",
    category: "tactile",
    color: "#996642",
  },
  {
    id: "cherry_brown",
    name: "Cherry MX Brown",
    category: "tactile",
    color: "#8c5e3c",
  },
  {
    id: "cherry_clear",
    name: "Cherry MX Clear",
    category: "tactile",
    color: "#cfd3da",
  },
  {
    id: "gateron_baby_kangaroo",
    name: "Gateron Baby Kangaroo",
    category: "tactile",
    color: "#d6a43c",
  },
  {
    id: "boba_u4t",
    name: "Gazzew Boba U4T",
    category: "tactile",
    color: "#d6c4a8",
  },
  {
    id: "boba_u4",
    name: "Gazzew Boba U4 Silent",
    category: "tactile",
    color: "#e4ddd2",
  },
  {
    id: "holy_panda",
    name: "Holy Panda",
    category: "tactile",
    color: "#f0c097",
  },
  {
    id: "glorious_panda",
    name: "Glorious Panda",
    category: "tactile",
    color: "#e8b384",
  },
  {
    id: "zealios_v2",
    name: "Zealios V2",
    category: "tactile",
    color: "#9366d6",
  },
  {
    id: "akko_lavender",
    name: "Akko Lavender Purple",
    category: "tactile",
    color: "#a78bfa",
  },
  { id: "durock_t1", name: "Durock T1", category: "tactile", color: "#4c9a92" },
  {
    id: "kailh_box_royal",
    name: "Kailh Box Royal",
    category: "tactile",
    color: "#8048b8",
  },
  { id: "topre_35g", name: "Topre 35g", category: "tactile", color: "#9ca8b8" },
  { id: "topre_45g", name: "Topre 45g", category: "tactile", color: "#8f9aa8" },
  { id: "topre_55g", name: "Topre 55g", category: "tactile", color: "#6e7987" },

  // Clicky
  {
    id: "cherry_blue",
    name: "Cherry MX Blue",
    category: "clicky",
    color: "#3b82d6",
  },
  {
    id: "cherry_green",
    name: "Cherry MX Green",
    category: "clicky",
    color: "#3e9c63",
  },
  {
    id: "gateron_blue",
    name: "Gateron Blue",
    category: "clicky",
    color: "#4b8ee0",
  },
  {
    id: "kailh_box_jade",
    name: "Kailh Box Jade",
    category: "clicky",
    color: "#3cb39b",
  },
  {
    id: "kailh_box_navy",
    name: "Kailh Box Navy",
    category: "clicky",
    color: "#2d5a9e",
  },
  {
    id: "kailh_box_white",
    name: "Kailh Box White",
    category: "clicky",
    color: "#d8dce0",
  },
  {
    id: "kailh_box_pink",
    name: "Kailh Box Pink",
    category: "clicky",
    color: "#e87aa4",
  },

  // Low-profile
  {
    id: "kailh_choc_red",
    name: "Kailh Choc Red",
    category: "low-profile",
    color: "#c94040",
  },
  {
    id: "kailh_choc_pro_red",
    name: "Kailh Choc Pro Red",
    category: "low-profile",
    color: "#dc5555",
  },
  {
    id: "kailh_choc_sunset",
    name: "Kailh Choc Sunset",
    category: "low-profile",
    color: "#e27b3c",
  },
  {
    id: "kailh_choc_pink",
    name: "Kailh Choc Pink",
    category: "low-profile",
    color: "#ec84ad",
  },
  {
    id: "kailh_choc_white",
    name: "Kailh Choc White",
    category: "low-profile",
    color: "#d8dce0",
  },
  {
    id: "kailh_choc_robin",
    name: "Kailh Choc Robin",
    category: "low-profile",
    color: "#49b8d1",
  },
  {
    id: "choc_twilight",
    name: "Choc Ambient Twilight",
    category: "low-profile",
    color: "#6d748c",
  },
  {
    id: "choc_nocturnal",
    name: "Choc Ambient Nocturnal",
    category: "low-profile",
    color: "#4b5166",
  },
  {
    id: "gateron_lp_red",
    name: "Gateron LP Red",
    category: "low-profile",
    color: "#d94854",
  },
  {
    id: "gateron_lp_brown",
    name: "Gateron LP Brown",
    category: "low-profile",
    color: "#996642",
  },
  {
    id: "gateron_lp_banana",
    name: "Gateron LP Banana",
    category: "low-profile",
    color: "#e5c23b",
  },
  {
    id: "apple_scissor",
    name: "Apple Scissor",
    category: "low-profile",
    color: "#9ca3af",
  },
  {
    id: "laptop_membrane",
    name: "Laptop / Scissor",
    category: "low-profile",
    color: "#71717a",
  },

  // Magnetic / Hall Effect
  {
    id: "lekker_l45",
    name: "Wooting Lekker L45",
    category: "magnetic",
    color: "#52a8eb",
  },
  {
    id: "lekker_he",
    name: "Wooting Lekker L60",
    category: "magnetic",
    color: "#3b9ae1",
  },
  {
    id: "gateron_jade_he",
    name: "Gateron Jade Magnetic",
    category: "magnetic",
    color: "#3cb39b",
  },
  {
    id: "geon_raw_he",
    name: "Geon Raw HE",
    category: "magnetic",
    color: "#8c939e",
  },
] as const;

export const KEYBOARD_BRANDS: readonly string[] = [
  "Kinesis",
  "Apple",
  "ZSA",
  "MoErgo",
  "Dygma",
  "Keychron",
  "HHKB",
  "OLKB",
  "Wooting",
  "NuPhy",
  "Lofree",
  "Leopold",
  "Realforce",
  "Mode",
  "Logitech",
  "Razer",
  "SteelSeries",
  "Corsair",
  "Ducky",
  "Varmilo",
  "Akko",
  "Epomaker",
  "Glorious",
  "Drop",
  "Mistel",
  "UHK",
  "Keyboardio",
  "SplitKB",
  "BastardKB",
  "Keebio",
  "boardsource",
  "foostan",
  "Neo",
  "Owlab",
  "ThinkPad",
  "Custom",
] as const;

export const KEYBOARD_PRESETS: readonly KeyboardPreset[] = [
  // Split Columnar / Contoured
  {
    id: "kinesis_adv360",
    brand: "Kinesis",
    model: "Advantage 360",
    displayName: "Advantage 360",
    formFactor: "split_columnar",
    defaultSwitchId: "gateron_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "kinesis_adv2",
    brand: "Kinesis",
    model: "Advantage2",
    displayName: "Advantage2",
    formFactor: "split_columnar",
    defaultSwitchId: "cherry_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "zsa_voyager",
    brand: "ZSA",
    model: "Voyager",
    displayName: "Voyager",
    formFactor: "split_columnar",
    defaultSwitchId: "kailh_choc_red",
    defaultLayout: "qwerty",
  },
  {
    id: "zsa_moonlander",
    brand: "ZSA",
    model: "Moonlander",
    displayName: "Moonlander",
    formFactor: "split_columnar",
    defaultSwitchId: "cherry_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "zsa_ergodox",
    brand: "ZSA",
    model: "ErgoDox EZ",
    displayName: "ErgoDox EZ",
    formFactor: "split_columnar",
    defaultSwitchId: "cherry_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "moergo_glove80",
    brand: "MoErgo",
    model: "Glove80",
    displayName: "Glove80",
    formFactor: "split_columnar",
    defaultSwitchId: "kailh_choc_red",
    defaultLayout: "qwerty",
  },
  {
    id: "dygma_defy",
    brand: "Dygma",
    model: "Defy",
    displayName: "Defy",
    formFactor: "split_columnar",
    defaultSwitchId: "kailh_silent_pink",
    defaultLayout: "qwerty",
  },
  {
    id: "corne_crkbd",
    brand: "foostan",
    model: "Corne",
    displayName: "Corne",
    formFactor: "split_columnar",
    defaultSwitchId: "kailh_choc_sunset",
    defaultLayout: "qwerty",
  },
  {
    id: "lily58",
    brand: "Custom",
    model: "Lily58 Pro",
    displayName: "Lily58 Pro",
    formFactor: "split_columnar",
    defaultSwitchId: "gateron_yellow",
    defaultLayout: "qwerty",
  },
  {
    id: "sofle",
    brand: "Custom",
    model: "Sofle",
    displayName: "Sofle",
    formFactor: "split_columnar",
    defaultSwitchId: "kailh_choc_red",
    defaultLayout: "qwerty",
  },
  {
    id: "ferris_sweep",
    brand: "Custom",
    model: "Ferris Sweep",
    displayName: "Ferris Sweep",
    formFactor: "split_columnar",
    defaultSwitchId: "choc_nocturnal",
    defaultLayout: "qwerty",
  },
  {
    id: "keyboardio_m100",
    brand: "Keyboardio",
    model: "Model 100",
    displayName: "Model 100",
    formFactor: "split_columnar",
    defaultSwitchId: "kailh_box_white",
    defaultLayout: "qwerty",
  },
  {
    id: "keyboardio_atreus",
    brand: "Keyboardio",
    model: "Atreus",
    displayName: "Atreus",
    formFactor: "split_columnar",
    defaultSwitchId: "kailh_box_white",
    defaultLayout: "qwerty",
  },
  {
    id: "splitkb_kyria",
    brand: "SplitKB",
    model: "Kyria",
    displayName: "Kyria",
    formFactor: "split_columnar",
    defaultSwitchId: "kailh_choc_sunset",
    defaultLayout: "qwerty",
  },
  {
    id: "splitkb_elora",
    brand: "SplitKB",
    model: "Elora",
    displayName: "Elora",
    formFactor: "split_columnar",
    defaultSwitchId: "choc_twilight",
    defaultLayout: "qwerty",
  },
  {
    id: "bastard_charybdis",
    brand: "BastardKB",
    model: "Charybdis",
    displayName: "Charybdis",
    formFactor: "split_columnar",
    defaultSwitchId: "boba_u4t",
    defaultLayout: "qwerty",
  },
  {
    id: "keebio_iris",
    brand: "Keebio",
    model: "Iris",
    displayName: "Iris",
    formFactor: "split_columnar",
    defaultSwitchId: "gateron_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "boardsource_lulu",
    brand: "boardsource",
    model: "Lulu",
    displayName: "Lulu",
    formFactor: "split_columnar",
    defaultSwitchId: "boba_u4t",
    defaultLayout: "qwerty",
  },

  // Split Staggered
  {
    id: "dygma_raise",
    brand: "Dygma",
    model: "Raise 2",
    displayName: "Raise 2",
    formFactor: "split_staggered",
    defaultSwitchId: "cherry_red",
    defaultLayout: "qwerty",
  },
  {
    id: "keychron_q11",
    brand: "Keychron",
    model: "Q11 Split",
    displayName: "Q11 Split",
    formFactor: "split_staggered",
    defaultSwitchId: "gateron_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "uhk_60",
    brand: "UHK",
    model: "60 v2",
    displayName: "60 v2",
    formFactor: "split_staggered",
    defaultSwitchId: "kailh_box_white",
    defaultLayout: "qwerty",
  },
  {
    id: "uhk_80",
    brand: "UHK",
    model: "80",
    displayName: "80",
    formFactor: "split_staggered",
    defaultSwitchId: "gateron_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "mistel_md770",
    brand: "Mistel",
    model: "MD770",
    displayName: "MD770",
    formFactor: "split_staggered",
    defaultSwitchId: "cherry_red",
    defaultLayout: "qwerty",
  },
  {
    id: "kinesis_freestyle",
    brand: "Kinesis",
    model: "Freestyle Pro",
    displayName: "Freestyle Pro",
    formFactor: "split_staggered",
    defaultSwitchId: "cherry_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "keebio_quefrency",
    brand: "Keebio",
    model: "Quefrency",
    displayName: "Quefrency",
    formFactor: "split_staggered",
    defaultSwitchId: "gateron_yellow",
    defaultLayout: "qwerty",
  },

  // Ortholinear
  {
    id: "olkb_planck",
    brand: "OLKB",
    model: "Planck",
    displayName: "Planck",
    formFactor: "ortholinear",
    defaultSwitchId: "boba_u4t",
    defaultLayout: "qwerty",
  },
  {
    id: "olkb_preonic",
    brand: "OLKB",
    model: "Preonic",
    displayName: "Preonic",
    formFactor: "ortholinear",
    defaultSwitchId: "holy_panda",
    defaultLayout: "qwerty",
  },
  {
    id: "boardsource_technik",
    brand: "boardsource",
    model: "Technik",
    displayName: "Technik",
    formFactor: "ortholinear",
    defaultSwitchId: "kailh_choc_red",
    defaultLayout: "qwerty",
  },
  {
    id: "id75",
    brand: "Custom",
    model: "ID75 Ortho",
    displayName: "ID75 Ortho",
    formFactor: "ortholinear",
    defaultSwitchId: "gateron_yellow",
    defaultLayout: "qwerty",
  },
  {
    id: "boardwalk",
    brand: "Custom",
    model: "Boardwalk",
    displayName: "Boardwalk",
    formFactor: "ortholinear",
    defaultSwitchId: "zealios_v2",
    defaultLayout: "qwerty",
  },

  // Alice / Arisu
  {
    id: "keychron_q8",
    brand: "Keychron",
    model: "Q8 Alice",
    displayName: "Q8 Alice",
    formFactor: "alice",
    defaultSwitchId: "gateron_oil_king",
    defaultLayout: "qwerty",
  },
  {
    id: "keychron_q10",
    brand: "Keychron",
    model: "Q10 Alice",
    displayName: "Q10 Alice",
    formFactor: "alice",
    defaultSwitchId: "gateron_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "neo_ergo",
    brand: "Neo",
    model: "Ergo",
    displayName: "Ergo",
    formFactor: "alice",
    defaultSwitchId: "hmx_xinhai",
    defaultLayout: "qwerty",
  },
  {
    id: "owlab_spring",
    brand: "Owlab",
    model: "Spring",
    displayName: "Spring",
    formFactor: "alice",
    defaultSwitchId: "alpaca",
    defaultLayout: "qwerty",
  },
  {
    id: "akko_alice",
    brand: "Akko",
    model: "ACR Pro Alice",
    displayName: "ACR Pro Alice",
    formFactor: "alice",
    defaultSwitchId: "akko_cream_yellow",
    defaultLayout: "qwerty",
  },

  // Standard Staggered
  {
    id: "apple_magic",
    brand: "Apple",
    model: "Magic Keyboard",
    displayName: "Magic Keyboard",
    formFactor: "staggered",
    defaultSwitchId: "apple_scissor",
    defaultLayout: "qwerty",
  },
  {
    id: "hhkb_hybrid",
    brand: "HHKB",
    model: "Hybrid",
    displayName: "Hybrid",
    formFactor: "staggered",
    defaultSwitchId: "topre_45g",
    defaultLayout: "qwerty",
  },
  {
    id: "hhkb_studio",
    brand: "HHKB",
    model: "Studio",
    displayName: "Studio",
    formFactor: "staggered",
    defaultSwitchId: "kailh_silent_pink",
    defaultLayout: "qwerty",
  },
  {
    id: "keychron_q1",
    brand: "Keychron",
    model: "Q1 Pro",
    displayName: "Q1 Pro",
    formFactor: "staggered",
    defaultSwitchId: "gateron_yellow",
    defaultLayout: "qwerty",
  },
  {
    id: "keychron_q2",
    brand: "Keychron",
    model: "Q2 Pro",
    displayName: "Q2 Pro",
    formFactor: "staggered",
    defaultSwitchId: "gateron_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "keychron_k3",
    brand: "Keychron",
    model: "K3 Max",
    displayName: "K3 Max",
    formFactor: "staggered",
    defaultSwitchId: "gateron_lp_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "wooting_60he",
    brand: "Wooting",
    model: "60HE+",
    displayName: "60HE+",
    formFactor: "staggered",
    defaultSwitchId: "lekker_he",
    defaultLayout: "qwerty",
  },
  {
    id: "wooting_80he",
    brand: "Wooting",
    model: "80HE",
    displayName: "80HE",
    formFactor: "staggered",
    defaultSwitchId: "lekker_l45",
    defaultLayout: "qwerty",
  },
  {
    id: "nuphy_air75",
    brand: "NuPhy",
    model: "Air75 v2",
    displayName: "Air75 v2",
    formFactor: "staggered",
    defaultSwitchId: "gateron_lp_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "nuphy_halo75",
    brand: "NuPhy",
    model: "Halo75 v2",
    displayName: "Halo75 v2",
    formFactor: "staggered",
    defaultSwitchId: "gateron_baby_kangaroo",
    defaultLayout: "qwerty",
  },
  {
    id: "lofree_flow",
    brand: "Lofree",
    model: "Flow",
    displayName: "Flow",
    formFactor: "staggered",
    defaultSwitchId: "kailh_choc_red",
    defaultLayout: "qwerty",
  },
  {
    id: "leopold_fc660m",
    brand: "Leopold",
    model: "FC660M",
    displayName: "FC660M",
    formFactor: "staggered",
    defaultSwitchId: "cherry_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "leopold_fc660c",
    brand: "Leopold",
    model: "FC660C",
    displayName: "FC660C",
    formFactor: "staggered",
    defaultSwitchId: "topre_45g",
    defaultLayout: "qwerty",
  },
  {
    id: "realforce_r3",
    brand: "Realforce",
    model: "R3",
    displayName: "R3",
    formFactor: "staggered",
    defaultSwitchId: "topre_45g",
    defaultLayout: "qwerty",
  },
  {
    id: "mode_sonnet",
    brand: "Mode",
    model: "Sonnet",
    displayName: "Sonnet",
    formFactor: "staggered",
    defaultSwitchId: "gateron_oil_king",
    defaultLayout: "qwerty",
  },
  {
    id: "mode_envoy",
    brand: "Mode",
    model: "Envoy",
    displayName: "Envoy",
    formFactor: "staggered",
    defaultSwitchId: "boba_u4t",
    defaultLayout: "qwerty",
  },
  {
    id: "logitech_mx_mech",
    brand: "Logitech",
    model: "MX Mechanical",
    displayName: "MX Mechanical",
    formFactor: "staggered",
    defaultSwitchId: "gateron_lp_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "logitech_mx_keys",
    brand: "Logitech",
    model: "MX Keys",
    displayName: "MX Keys",
    formFactor: "staggered",
    defaultSwitchId: "laptop_membrane",
    defaultLayout: "qwerty",
  },
  {
    id: "razer_huntsman",
    brand: "Razer",
    model: "Huntsman V3 Pro",
    displayName: "Huntsman V3 Pro",
    formFactor: "staggered",
    defaultSwitchId: "lekker_he",
    defaultLayout: "qwerty",
  },
  {
    id: "steelseries_apex",
    brand: "SteelSeries",
    model: "Apex Pro",
    displayName: "Apex Pro",
    formFactor: "staggered",
    defaultSwitchId: "gateron_jade_he",
    defaultLayout: "qwerty",
  },
  {
    id: "ducky_one3",
    brand: "Ducky",
    model: "One 3",
    displayName: "One 3",
    formFactor: "staggered",
    defaultSwitchId: "cherry_red",
    defaultLayout: "qwerty",
  },
  {
    id: "corsair_k70",
    brand: "Corsair",
    model: "K70 Pro",
    displayName: "K70 Pro",
    formFactor: "staggered",
    defaultSwitchId: "cherry_red",
    defaultLayout: "qwerty",
  },
  {
    id: "varmilo_va87m",
    brand: "Varmilo",
    model: "VA87M",
    displayName: "VA87M",
    formFactor: "staggered",
    defaultSwitchId: "cherry_brown",
    defaultLayout: "qwerty",
  },
  {
    id: "epomaker_th80",
    brand: "Epomaker",
    model: "TH80 Pro",
    displayName: "TH80 Pro",
    formFactor: "staggered",
    defaultSwitchId: "gateron_yellow",
    defaultLayout: "qwerty",
  },
  {
    id: "glorious_gmmk_pro",
    brand: "Glorious",
    model: "GMMK Pro",
    displayName: "GMMK Pro",
    formFactor: "staggered",
    defaultSwitchId: "glorious_panda",
    defaultLayout: "qwerty",
  },
  {
    id: "drop_alt",
    brand: "Drop",
    model: "ALT",
    displayName: "ALT",
    formFactor: "staggered",
    defaultSwitchId: "holy_panda",
    defaultLayout: "qwerty",
  },
  {
    id: "drop_ctrl",
    brand: "Drop",
    model: "CTRL",
    displayName: "CTRL",
    formFactor: "staggered",
    defaultSwitchId: "holy_panda",
    defaultLayout: "qwerty",
  },
  {
    id: "thinkpad_tp",
    brand: "ThinkPad",
    model: "TrackPoint",
    displayName: "TrackPoint",
    formFactor: "staggered",
    defaultSwitchId: "laptop_membrane",
    defaultLayout: "qwerty",
  },
] as const;

export function getSwitchById(id: string): SwitchDefinition {
  return (
    SWITCH_OPTIONS.find((s) => s.id === id) ?? {
      id: "gateron_brown",
      name: "Gateron Brown",
      category: "tactile",
      color: "#996642",
    }
  );
}

export function getFormFactorInfo(
  formFactor: KeyboardFormFactor,
): FormFactorDefinition {
  return (
    FORM_FACTORS.find((f) => f.id === formFactor) ?? {
      id: "staggered",
      label: "staggered",
      shortLabel: "staggered",
      description: "Standard row-staggered keyboard",
    }
  );
}
