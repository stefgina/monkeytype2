import { Link } from "@tanstack/solid-router";
import { JSXElement } from "solid-js";

import { getRoutePage } from "../../../states/router";
import { isFocusMode } from "../../../states/test";
import { restartTest } from "../../../test/test-logic";
import { cn } from "../../../utils/cn";
import { isDevEnvironment } from "../../../utils/env";

export function Logo(): JSXElement {
  return (
    <Link
      to="/"
      class="group/logo -m-2 flex h-6 w-max gap-2 rounded-[0.8rem] p-2"
      aria-label="monkeytype2 Home"
      style={{
        "box-sizing": "content-box",
        "font-family": "Lexend Deca ,sans-serif",
      }}
      data-ui-element="logo"
      onClick={() => {
        if (getRoutePage() === "test") void restartTest();
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="-680 -1030 300 180"
        class={cn(
          "h-full overflow-visible fill-[currentColor] text-main transition-colors",
          {
            "text-sub": isFocusMode(),
          },
        )}
      >
        <defs>
          <linearGradient
            id="mt2-logo-liquid"
            gradientUnits="userSpaceOnUse"
            x1="-530"
            y1="-925"
            x2="-530"
            y2="-730"
          >
            <stop offset="0%" style={{ "stop-color": "#6d28d9" }}></stop>
            <stop offset="38%" style={{ "stop-color": "#9333ea" }}></stop>
            <stop offset="72%" style={{ "stop-color": "#c026d3" }}></stop>
            <stop offset="100%" style={{ "stop-color": "#e879f9" }}></stop>
          </linearGradient>
          <clipPath id="mt2-dip-wave">
            <path d="M -690 -904 C -645 -920 -605 -892 -555 -906 C -505 -920 -462 -894 -415 -908 C -396 -913 -382 -908 -370 -902 L -370 -835 L -690 -835 Z"></path>
          </clipPath>
          <g id="mt2-kb-glyph">
            <path d="M -430 -910 L -430 -910 C -424.481 -910 -420 -905.519 -420 -900 L -420 -900 C -420 -894.481 -424.481 -890 -430 -890 L -430 -890 C -435.519 -890 -440 -894.481 -440 -900 L -440 -900 C -440 -905.519 -435.519 -910 -430 -910 Z"></path>
            <path d=" M -570 -910 L -510 -910 C -504.481 -910 -500 -905.519 -500 -900 L -500 -900 C -500 -894.481 -504.481 -890 -510 -890 L -570 -890 C -575.519 -890 -580 -894.481 -580 -900 L -580 -900 C -580 -905.519 -575.519 -910 -570 -910 Z "></path>
            <path d="M -590 -970 L -590 -970 C -584.481 -970 -580 -965.519 -580 -960 L -580 -940 C -580 -934.481 -584.481 -930 -590 -930 L -590 -930 C -595.519 -930 -600 -934.481 -600 -940 L -600 -960 C -600 -965.519 -595.519 -970 -590 -970 Z"></path>
            <path d=" M -639.991 -960.515 C -639.72 -976.836 -626.385 -990 -610 -990 L -610 -990 C -602.32 -990 -595.31 -987.108 -590 -982.355 C -584.69 -987.108 -577.68 -990 -570 -990 L -570 -990 C -553.615 -990 -540.28 -976.836 -540.009 -960.515 C -540.001 -960.345 -540 -960.172 -540 -960 L -540 -960 L -540 -940 C -540 -934.481 -544.481 -930 -550 -930 L -550 -930 C -555.519 -930 -560 -934.481 -560 -940 L -560 -960 L -560 -960 C -560 -965.519 -564.481 -970 -570 -970 C -575.519 -970 -580 -965.519 -580 -960 L -580 -960 L -580 -960 L -580 -940 C -580 -934.481 -584.481 -930 -590 -930 L -590 -930 C -595.519 -930 -600 -934.481 -600 -940 L -600 -960 L -600 -960 L -600 -960 L -600 -960 L -600 -960 L -600 -960 L -600 -960 L -600 -960 C -600 -965.519 -604.481 -970 -610 -970 C -615.519 -970 -620 -965.519 -620 -960 L -620 -960 L -620 -940 C -620 -934.481 -624.481 -930 -630 -930 L -630 -930 C -635.519 -930 -640 -934.481 -640 -940 L -640 -960 L -640 -960 C -640 -960.172 -639.996 -960.344 -639.991 -960.515 Z "></path>
            <path d=" M -460 -930 L -460 -900 C -460 -894.481 -464.481 -890 -470 -890 L -470 -890 C -475.519 -890 -480 -894.481 -480 -900 L -480 -930 L -508.82 -930 C -514.99 -930 -520 -934.481 -520 -940 L -520 -940 C -520 -945.519 -514.99 -950 -508.82 -950 L -431.18 -950 C -425.01 -950 -420 -945.519 -420 -940 L -420 -940 C -420 -934.481 -425.01 -930 -431.18 -930 L -460 -930 Z "></path>
            <path d="M -470 -990 L -430 -990 C -424.481 -990 -420 -985.519 -420 -980 L -420 -980 C -420 -974.481 -424.481 -970 -430 -970 L -470 -970 C -475.519 -970 -480 -974.481 -480 -980 L -480 -980 C -480 -985.519 -475.519 -990 -470 -990 Z"></path>
            <path d=" M -630 -910 L -610 -910 C -604.481 -910 -600 -905.519 -600 -900 L -600 -900 C -600 -894.481 -604.481 -890 -610 -890 L -630 -890 C -635.519 -890 -640 -894.481 -640 -900 L -640 -900 C -640 -905.519 -635.519 -910 -630 -910 Z "></path>
            <path d=" M -515 -990 L -510 -990 C -504.481 -990 -500 -985.519 -500 -980 L -500 -980 C -500 -974.481 -504.481 -970 -510 -970 L -515 -970 C -520.519 -970 -525 -974.481 -525 -980 L -525 -980 C -525 -985.519 -520.519 -990 -515 -990 Z "></path>
            <path d=" M -660 -910 L -680 -910 L -680 -980 C -680 -1007.596 -657.596 -1030 -630 -1030 L -430 -1030 C -402.404 -1030 -380 -1007.596 -380 -980 L -380 -900 C -380 -872.404 -402.404 -850 -430 -850 L -630 -850 C -657.596 -850 -680 -872.404 -680 -900 L -680 -920 L -660 -920 L -660 -900 C -660 -883.443 -646.557 -870 -630 -870 L -430 -870 C -413.443 -870 -400 -883.443 -400 -900 L -400 -980 C -400 -996.557 -413.443 -1010 -430 -1010 L -630 -1010 C -646.557 -1010 -660 -996.557 -660 -980 L -660 -910 Z "></path>
          </g>
        </defs>
        {/* Base yellow keyboard icon */}
        <use href="#mt2-kb-glyph"></use>
        {/* Dipped purple liquid coating over the lower third + drops pulling off */}
        <g
          fill="url(#mt2-logo-liquid)"
          class={cn("transition-opacity duration-250", {
            "opacity-35": isFocusMode(),
          })}
        >
          <use
            href="#mt2-kb-glyph"
            style={{ "clip-path": "url(#mt2-dip-wave)" }}
          ></use>
          {/* Left smooth liquid bead pulling off the dipped rim */}
          <path d="M -640 -854 C -628 -854 -624 -845 -624 -833 C -624 -821 -618 -811 -610 -811 C -602 -811 -596 -821 -596 -833 C -596 -845 -592 -854 -580 -854 Z"></path>
          {/* Center-left elongated liquid drip */}
          <path d="M -574 -854 C -558 -854 -554 -841 -555 -822 C -556 -806 -551 -791 -540 -791 C -529 -791 -524 -806 -525 -822 C -526 -841 -522 -854 -506 -854 Z"></path>
          {/* Detached teardrop falling beneath the main drip */}
          <path d="M -540 -777 C -540 -777 -552 -759 -552 -750 C -552 -743 -546.8 -738 -540 -738 C -533.2 -738 -528 -743 -528 -750 C -528 -759 -540 -777 -540 -777 Z"></path>
          {/* Right soft hanging drop */}
          <path d="M -476 -854 C -464 -854 -460 -844 -461 -831 C -462 -820 -457 -812 -450 -812 C -443 -812 -438 -820 -439 -831 C -440 -844 -436 -854 -424 -854 Z"></path>
          {/* Small detached droplet below right drop */}
          <path d="M -450 -799 C -450 -799 -458 -787 -458 -781 C -458 -776.5 -454.5 -773 -450 -773 C -445.5 -773 -442 -776.5 -442 -781 C -442 -787 -450 -799 -450 -799 Z"></path>
        </g>
      </svg>
      <div class="hidden h-6 place-content-center text-[2rem] leading-0 sm:grid">
        <div
          class={cn(
            "-mt-[1.65em] hidden pl-[0.5em] text-[0.315em] leading-0 text-sub transition-colors duration-125 group-focus-visible/logo:text-transparent lg:block",
            {
              "text-transparent": isFocusMode(),
            },
          )}
          data-ui-element="logoSubtext"
        >
          {isDevEnvironment() ? "localhost" : "monkey see"}
        </div>
        <h1
          class={cn("-mt-[0.11em] text-text transition-colors duration-250", {
            "text-sub": isFocusMode(),
          })}
          data-ui-element="logoText"
        >
          monkeytype
          <span
            class={cn(
              "bg-gradient-to-tr from-[#7c3aed] via-[#a855f7] to-[#e879f9] bg-clip-text font-semibold text-transparent transition-opacity duration-250",
              {
                "opacity-40": isFocusMode(),
              },
            )}
          >
            2
          </span>
        </h1>
      </div>
    </Link>
  );
}
