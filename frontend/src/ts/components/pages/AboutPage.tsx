import { useQuery } from "@tanstack/solid-query";
import { For, JSXElement, Show } from "solid-js";

import {
  getSpeedHistogramQueryOptions,
  getTypingStatsQueryOptions,
} from "../../queries/public";
import { showModal } from "../../states/modals";
import { getTheme } from "../../theme/state";
import { getNumberWithMagnitude } from "../../utils/numbers";
import AsyncContent from "../common/AsyncContent";
import { Button } from "../common/Button";
import { ChartJs } from "../common/ChartJs";
import { H2, H3 } from "../common/Headers";
import { CommandlineHotkey } from "../core/hotkeys/CommandlineHotkey";
import { QuickRestartHotkey } from "../core/hotkeys/QuickRestartHotkey";

const MT2_SUPPORTERS: readonly string[] = [];

const MT2_CONTRIBUTORS: readonly { name: string; href: string }[] = [
  {
    name: "Stefanos Ginargyros (@stefgina)",
    href: "https://github.com/stefgina",
  },
];

export function AboutPage(): JSXElement {
  const typingStats = useQuery(() => getTypingStatsQueryOptions());

  const speedHistogram = useQuery(() => getSpeedHistogramQueryOptions());

  const numberOfHistogramRecords = (data?: { y: number }[]) => {
    if (data === undefined) return "";
    const sum = getNumberWithMagnitude(
      data.reduce((sum, it) => (sum += it.y), 0),
    );
    return `${sum.roundedTo2} ${sum.orderOfMagnitude}`;
  };

  return (
    <div class="content-grid grid gap-8">
      <section class="text-center text-sub">
        <span class="text-text">monkeytype</span>
        <span class="bg-gradient-to-tr from-[#7c3aed] via-[#a855f7] to-[#e879f9] bg-clip-text font-semibold text-transparent">
          2
        </span>{" "}
        — built by{" "}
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
        An independent, ad-free open-source fork of{" "}
        <a
          href="https://github.com/monkeytypegame/monkeytype"
          target="_blank"
          rel="noopener noreferrer"
        >
          Monkeytype
        </a>{" "}
        (originally created by Miodec &amp; contributors, licensed under GNU
        GPL-3.0).
      </section>
      <section>
        <AsyncContent
          alwaysShowContent
          queries={{ typingStats }}
          errorMessage="Failed to get global typing stats"
        >
          {({ typingStatsData }) => (
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <For
                each={
                  [
                    [
                      "total tests started",
                      () => typingStatsData()?.testsStarted,
                    ],
                    ["total typing time", () => typingStatsData()?.timeTyping],
                    [
                      "total tests completed",
                      () => typingStatsData()?.testsCompleted,
                    ],
                  ] as const
                }
              >
                {([title, stat]) => (
                  <div class="text-center">
                    <div class="text-sub">{title}</div>
                    <div class="text-5xl">{stat()?.text ?? "-"}</div>
                    <div class="text-xl">{stat()?.subText ?? "-"}</div>
                  </div>
                )}
              </For>
            </div>
          )}
        </AsyncContent>
      </section>
      <section class="h-48 w-full">
        <AsyncContent
          alwaysShowContent
          queries={{ speedHistogram }}
          errorMessage="Failed to get global speed stats for histogram"
        >
          {({ speedHistogramData }) => (
            <>
              <ChartJs
                name="SpeedHistogram"
                type="bar"
                data={{
                  labels: speedHistogramData()?.labels ?? [],
                  datasets: [
                    {
                      yAxisID: "count",
                      label: "Users",
                      data: speedHistogramData()?.data ?? [],
                      minBarLength: 2,
                      backgroundColor: getTheme().main,
                      borderColor: getTheme().main,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  hover: {
                    mode: "nearest",
                    intersect: false,
                  },
                  scales: {
                    x: {
                      axis: "x",
                      bounds: "ticks",
                      display: true,
                      title: {
                        display: false,
                        text: "Bucket",
                      },
                      offset: true,
                    },
                    count: {
                      axis: "y",
                      beginAtZero: true,
                      min: 0,
                      ticks: {
                        autoSkip: true,
                        autoSkipPadding: 20,
                        stepSize: 10,
                      },
                      display: true,
                      title: {
                        display: true,
                        text: "Users",
                      },
                    },
                  },
                  plugins: {
                    annotation: {
                      annotations: [],
                    },
                    tooltip: {
                      animation: { duration: 250 },
                      intersect: false,
                      mode: "index",
                      callbacks: {
                        afterLabel: (context) => {
                          return (
                            (context.raw as { topPercentage?: string })
                              .topPercentage ?? ""
                          );
                        },
                      },
                    },
                  },
                }}
              />
              <div class="text-right text-xs text-sub">
                distribution of time 60 leaderboard results (wpm) <br />
                {numberOfHistogramRecords(speedHistogramData()?.data)} total
                results
              </div>
            </>
          )}
        </AsyncContent>
      </section>
      <section>
        <H2 fa={{ icon: "fa-info-circle" }} text="about" />
        <p>
          This project was created because I couldn&apos;t find a decent project
          that could track my scores when I started typing on split keyboards. I
          love Monkeytype (which I think is the best), so I built monkeytype2 on
          top of it with the additions I wanted: per-keyboard profiles (brand,
          model, switches, physical category, and layout), layout-aware
          keystroke heatmaps including symbols, slowest &amp; most missed keys,
          and a per-key speed &amp; accuracy breakdown chart.
          <br />
          <br />
          monkeytype2 is completely ad-free and open-source under GNU GPL-3.0.
          Test yourself in various modes, track separate scores for each
          keyboard you own, and pinpoint the exact keys holding you back.
        </p>
      </section>
      <section>
        <H3 fa={{ icon: "fa-align-left" }} text="word set" />
        <p>
          By default, this website uses the most common 200 words in the English
          language to generate its tests. You can change to an expanded set
          (1000 most common words) in the options, or change the language
          entirely.
        </p>
      </section>
      <section>
        <H3 fa={{ icon: "fa-keyboard" }} text="keybinds" />
        <p>
          You can use <QuickRestartHotkey /> to restart the typing test. Open
          the command line by pressing <CommandlineHotkey /> - there you can
          access all the functionality you need without touching your mouse. You
          can also press <kbd>alt + k</kbd> to switch keyboards,{" "}
          <kbd>alt + m / t</kbd> to cycle mode and length, and{" "}
          <kbd>alt + 1-4</kbd> to jump between pages.
        </p>
      </section>
      <section>
        <H3 fa={{ icon: "fa-list-ol" }} text="stats" />
        <dl class="grid">
          <dt class="col-1 mr-4">wpm</dt>
          <dd class="col-2">
            - total number of characters in the correctly typed words (including
            spaces), divided by 5 and normalised to 60 seconds.
          </dd>

          <dt class="col-1 mr-4">raw wpm</dt>
          <dd class="col-2">
            {" "}
            - calculated just like wpm, but also includes incorrect words.
          </dd>

          <dt class="col-1 mr-4">acc</dt>
          <dd class="col-2"> - percentage of correctly pressed keys.</dd>

          <dt class="col-1 mr-4">char</dt>
          <dd class="col-2">
            - correct characters / incorrect characters. Calculated after the
            test has ended.
          </dd>

          <dt class="col-1 mr-4">consistency</dt>
          <dd class="col-2">
            - based on the variance of your raw wpm. Closer to 100% is better.
            Calculated using the coefficient of variation of raw wpm and mapped
            onto a scale from 0 to 100.
          </dd>

          <dt class="col-1 mr-4">per-keyboard stats</dt>
          <dd class="col-2">
            - separate personal bests, history, and averages tracked for each
            keyboard setup (brand, model, switches, physical layout, and
            keymap).
          </dd>

          <dt class="col-1 mr-4">keystroke heatmap</dt>
          <dd class="col-2">
            - physical layout-aware map (split columnar, split staggered,
            ortholinear, alice, or staggered) showing per-key speed and accuracy
            across letters and symbols.
          </dd>

          <dt class="col-1 mr-4">slowest keys</dt>
          <dd class="col-2">
            - keys with the highest average latency, expandable to all keys
            statistically slower than your distribution (&gt; +0.75σ).
          </dd>

          <dt class="col-1 mr-4">most missed keys</dt>
          <dd class="col-2">
            - keys with the most errors, ordered by total misses and then worst
            accuracy, expandable to all missed keys.
          </dd>

          <dt class="col-1 mr-4">per-key breakdown</dt>
          <dd class="col-2">
            - interactive chart comparing speed (wpm) or accuracy (%) for every
            typed letter and symbol individually.
          </dd>
        </dl>
      </section>
      <section>
        <H3 fa={{ icon: "fa-chart-area" }} text="results screen" />
        <p>
          After completing a test you will see your wpm, raw wpm, accuracy,
          character stats, consistency, and speed graph over the duration of the
          test — followed by your active keyboard&apos;s keystroke heatmap,
          slowest &amp; most missed keys, and per-key breakdown chart.
        </p>
      </section>
      <section>
        <H3 fa={{ icon: "fa-bug" }} text="bug report or feature request" />
        <p>
          If you encounter a bug, or have a feature request, please reach out to
          Stefanos Ginargyros on GitHub (@stefgina) or open an issue on the
          repository.
        </p>
      </section>
      <div></div>
      <section>
        <H2 fa={{ icon: "fa-life-ring" }} text="support" />
        <p>
          monkeytype2 is completely ad-free, free to use, and open-source under
          GNU GPL-3.0. Star the project, follow along, or contribute on GitHub!
        </p>
        <div class="mt-4 text-xl">
          <Button
            fa={{
              icon: "fa-donate",
            }}
            onClick={() => showModal("Support")}
            text="support"
            class="w-full p-8"
          />
        </div>
      </section>
      <div></div>
      <section>
        <H2 fa={{ icon: "fa-envelope" }} text="contact" />
        <p>
          Maintained by Stefanos Ginargyros (@stefgina). Reach out or explore
          the code below.
        </p>
        <div class="mt-4 grid w-full grid-cols-1 gap-4 text-xl sm:grid-cols-2 lg:grid-cols-4">
          <Button
            text="contact"
            fa={{ icon: "fa-envelope" }}
            onClick={() => showModal("Contact")}
            class="w-full px-4 py-8 whitespace-nowrap"
          />
          <Button
            text="linkedin"
            fa={{ icon: "fa-linkedin", variant: "brand" }}
            href="https://www.linkedin.com/in/stefanos-gin/"
            class="w-full px-4 py-8 whitespace-nowrap"
          />
          <Button
            text="stefgina github"
            fa={{ icon: "fa-github", variant: "brand" }}
            href="https://github.com/stefgina"
            class="w-full px-4 py-8 whitespace-nowrap"
          />
          <Button
            text="og monkeytype"
            fa={{ icon: "fa-code-branch" }}
            href="https://github.com/monkeytypegame/monkeytype"
            class="w-full px-4 py-8 whitespace-nowrap"
          />
        </div>
      </section>
      <div></div>
      <section>
        <H2 fa={{ icon: "fa-users" }} text="credits" />
        <p>
          <Button
            variant="text"
            text="Monkeytype (original)"
            href="https://monkeytype.com"
            class="p-0 pt-2 pr-2 pb-2"
          />
          created by{" "}
          <Button
            variant="text"
            text="Miodec"
            href="https://github.com/Miodec"
            class="p-0 pt-2 pr-2 pb-2"
          />
          and the{" "}
          <Button
            variant="text"
            text="original Monkeytype contributors"
            href="https://github.com/monkeytypegame/monkeytype/graphs/contributors"
            class="p-0 pt-2 pr-2 pb-2"
          />
          under GNU GPL-3.0 — the incredible foundation that makes monkeytype2
          possible.
        </p>
      </section>
      <div></div>
      <section>
        <H2
          id="supporters_title"
          fa={{ icon: "fa-hand-holding-usd" }}
          text="top supporters"
        />
        <Show
          when={MT2_SUPPORTERS.length > 0}
          fallback={
            <p class="text-sub">
              monkeytype2 is a brand new ad-free project — no supporters listed
              yet.
            </p>
          }
        >
          <div
            class="grid"
            style={{
              "grid-template-columns": "repeat(auto-fill, minmax(13em, 1fr))",
            }}
          >
            <For each={MT2_SUPPORTERS}>{(name) => <div>{name}</div>}</For>
          </div>
        </Show>
      </section>
      <div></div>
      <section>
        <H2
          id="contributors_title"
          fa={{ icon: "fa-code-branch" }}
          text="contributors"
        />
        <div
          class="grid gap-y-2"
          style={{
            "grid-template-columns": "repeat(auto-fill, minmax(16em, 1fr))",
          }}
        >
          <For each={MT2_CONTRIBUTORS}>
            {(contributor) => (
              <a
                href={contributor.href}
                target="_blank"
                rel="noopener noreferrer"
                class="text-text hover:text-main"
              >
                {contributor.name}
              </a>
            )}
          </For>
        </div>
      </section>
    </div>
  );
}
