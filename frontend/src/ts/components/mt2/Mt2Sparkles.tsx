import { JSXElement } from "solid-js";

export function Mt2Sparkles(): JSXElement {
  return (
    <span
      aria-hidden="true"
      class="pointer-events-none absolute -top-0.5 -right-0.5 z-10 flex h-3.5 w-3.5 items-center justify-center"
    >
      <svg
        viewBox="0 0 24 24"
        class="mt2-sprite-primary h-2.5 w-2.5"
        fill="none"
      >
        <defs>
          <linearGradient
            id="mt2SparkleGrad-stats"
            x1="0%"
            y1="100%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" style={{ "stop-color": "#7c3aed" }}></stop>
            <stop offset="50%" style={{ "stop-color": "#a855f7" }}></stop>
            <stop offset="100%" style={{ "stop-color": "#e879f9" }}></stop>
          </linearGradient>
        </defs>
        <path
          d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z"
          fill="url(#mt2SparkleGrad-stats)"
        ></path>
      </svg>
    </span>
  );
}
