import { JSXElement } from "solid-js";

type Props = {
  idPrefix: string;
  variant: "icon" | "pill";
};

export function Mt2Sparkles(props: Props): JSXElement {
  const gradId = () => `mt2SparkleGrad-${props.idPrefix}`;

  const primaryPos = () =>
    props.variant === "icon" ? "-top-0.5 -right-0.5" : "-top-1.5 -right-1.5";
  const secondaryPos = () =>
    props.variant === "icon" ? "bottom-0 left-0" : "-bottom-1 left-2";
  const tertiaryPos = () =>
    props.variant === "icon" ? "top-0.5 left-0.5" : "-top-1 left-6";

  return (
    <>
      <span
        aria-hidden="true"
        class={`pointer-events-none absolute z-10 flex h-3.5 w-3.5 items-center justify-center ${primaryPos()}`}
      >
        <svg
          viewBox="0 0 24 24"
          class="mt2-sprite-primary h-2.5 w-2.5"
          fill="none"
        >
          <defs>
            <linearGradient id={gradId()} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" style={{ "stop-color": "#7c3aed" }}></stop>
              <stop offset="50%" style={{ "stop-color": "#a855f7" }}></stop>
              <stop offset="100%" style={{ "stop-color": "#e879f9" }}></stop>
            </linearGradient>
          </defs>
          <path
            d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z"
            fill={`url(#${gradId()})`}
          ></path>
        </svg>
      </span>
      <span
        aria-hidden="true"
        class={`pointer-events-none absolute z-10 flex h-2.5 w-2.5 items-center justify-center ${secondaryPos()}`}
      >
        <svg
          viewBox="0 0 24 24"
          class="mt2-sprite-secondary h-1.5 w-1.5"
          fill="#c084fc"
        >
          <path d="M12 1.5L14.6 9.4L22.5 12L14.6 14.6L12 22.5L9.4 14.6L1.5 12L9.4 9.4L12 1.5Z"></path>
        </svg>
      </span>
      <span
        aria-hidden="true"
        class={`pointer-events-none absolute z-10 flex h-2 w-2 items-center justify-center ${tertiaryPos()}`}
      >
        <svg
          viewBox="0 0 24 24"
          class="mt2-sprite-tertiary h-1.5 w-1.5"
          fill="#e879f9"
        >
          <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"></path>
        </svg>
      </span>
    </>
  );
}
