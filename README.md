# monkeytype2

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-a855f7?style=for-the-badge)](./LICENSE)&nbsp;
[![SolidJS](https://img.shields.io/badge/SolidJS-2C4F7C?style=for-the-badge&logo=solid&logoColor=white)](https://www.solidjs.com/)&nbsp;
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)&nbsp;
[![Vite](https://img.shields.io/badge/Vite-9135FF?style=for-the-badge&logo=Vite&logoColor=white)](https://vitejs.dev/)&nbsp;
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)&nbsp;
[![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)

**Live site:** <https://monkeytype2.com>

An ad-free, no-login open-source typing test built on [Monkeytype](https://github.com/monkeytypegame/monkeytype) (GNU GPL-3.0) for tracking separate scores and per-key analytics across multiple keyboards — created because I couldn't find a decent way to track my progress separately when learning split keyboards.

> **Note:** monkeytype2 is an independent, unofficial GPL-3.0 fork of [Monkeytype](https://monkeytype.com) and is not affiliated with or endorsed by `monkeytype.com` or Miodec.

## What's New in monkeytype2

- **Per-Keyboard Profiles:** Save multiple keyboards with Brand → Model dropdowns (36 brands, 60+ models), 60 colored switches with search filter, physical category (`staggered`, `split columnar`, `split staggered`, `ortholinear`, `alice`), and key layout (`QWERTY`, `Colemak`, `Colemak-DH`, `Dvorak`, `Workman`, `AZERTY`, `QWERTZ`), plus discrete custom text editing for any brand, model, or switch.
- **Layout-Aware Keystroke Heatmap:** Visualizes per-key speed and accuracy across letters and symbols mapped to your keyboard's actual physical geometry.
- **Slowest & Most Missed Keys:** Highlights your top slowest keys (expandable to all `+0.75σ` statistical outliers) and most missed keys (sorted by misses, then worst accuracy).
- **Per-Key Breakdown Chart:** Interactive bar graph plotting speed (WPM + average line) or accuracy (%) for every typed letter and symbol.
- **Local-Only & Ad-Free:** No login, no accounts, no ads, no tracking — everything is saved locally in your browser (`localStorage`) with one-click JSON export.
- **Keyboard-First Navigation:** `Alt+K` to switch keyboards, `Alt+M / T` to cycle mode & length, `Alt+1–4` to jump between pages.

## Local Development

```bash
pnpm install
pnpm --filter @monkeytype/frontend exec vite build
pnpm --filter @monkeytype/frontend exec vite preview --port 3000
```

## Credits & License

- Built and maintained by [Stefanos Ginargyros (@stefgina)](https://github.com/stefgina) ([LinkedIn](https://www.linkedin.com/in/stefanos-gin/)).
- Based on [Monkeytype](https://github.com/monkeytypegame/monkeytype) by [Miodec](https://github.com/Miodec) and the [original Monkeytype contributors](https://github.com/monkeytypegame/monkeytype/graphs/contributors).
- Licensed under the **GNU General Public License v3.0** — see [`LICENSE`](./LICENSE) and [`NOTICE.md`](./NOTICE.md).
