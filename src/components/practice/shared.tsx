/**
 * Small presentational helpers shared by the practice island and its results
 * panel. They are pure functions of their arguments, so the results view can
 * use them without importing the stateful island, and the island file stays
 * focused on run state instead of markup details.
 */

import type { ClusterState, WordStatus } from "../../engine/compare";
import type { CaretStyle } from "../../lib/settings";

/** Time-mode chips in **seconds**, monkeytype-style. */
export const TIME_CHIPS: readonly number[] = [15, 30, 60, 120, 300];
export const WORD_GOALS: readonly number[] = [10, 25, 50, 100];
export const TEST_MODES = ["time", "words", "zen", "custom"] as const;
export type TestMode = (typeof TEST_MODES)[number];
/** How many typed words the results screen lists back. */
export const WORD_HISTORY_ROWS = 40;

export function clusterClass(
  state: ClusterState,
  isNext: boolean,
  blindMode: boolean,
  caretStyle: CaretStyle,
): string {
  // The bar caret is a separate gliding element (`.tk-caret`) that the island
  // measures and slides between clusters; a border here would teleport in
  // steps of one cluster. The underline caret stays a border — it belongs to
  // the letter it marks.
  const caret = isNext && caretStyle === "underline" ? " border-b-2 border-accent" : "";

  // Blind mode: correctness is never coloured — raw speed only.
  if (blindMode) return `text-text${caret}`;

  switch (state) {
    case "correct":
      // Typed text is the page's foreground colour: nothing glows, it simply
      // steps out of the dim untyped field — the monkeytype convention.
      return `text-text${caret}`;
    case "wrong":
      return `text-wrong underline decoration-wrong decoration-2 underline-offset-4${caret}`;
    case "extra":
      return `text-wrong/80${caret}`;
    default:
      return `text-pending${caret}`;
  }
}

export function wordClass(status: WordStatus): string {
  switch (status) {
    case "correct":
      return "opacity-70";
    case "active":
      return "rounded-control bg-accent-soft";
    default:
      return "";
  }
}

/** One labelled live statistic on the practice page and the results panel. */
export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div class="flex min-w-[4.5rem] flex-col">
      <span class="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">{label}</span>
      <span class="text-lg font-semibold tabular-nums leading-tight text-text">{value}</span>
    </div>
  );
}
