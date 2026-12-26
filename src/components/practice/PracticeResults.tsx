/**
 * The results panel of a finished run: the headline numbers, the mistakes, the
 * optional word history, the retry / next buttons and the share card. It is a
 * pure view over values the practice island already computed, so the island
 * keeps the state machine and this file keeps the markup.
 */

import type { Mistake, WordResult } from "../../engine/compare";
import { consistency, formatDuration, speedSeries, type Stats } from "../../engine/metrics";
import { useTranslations, type Lang } from "../../i18n";
import { formatNumeral } from "../../lib/numerals";
import type { WordHistory } from "../../lib/settings";
import ShareResult from "../ShareResult";
import SpeedChart from "../SpeedChart";
import { Stat, WORD_HISTORY_ROWS } from "./shared";

interface Props {
  lang: Lang;
  numerals: "latin" | "bengali";
  stats: Stats;
  /** Per-second speed samples of the finished run, for the consistency score. */
  finalSamples: readonly number[];
  /** Set when a minimum speed or accuracy cut the run short. */
  failReason: "wpm" | "accuracy" | null;
  /** Best speed for this test type before the run started, if there was one. */
  previousBest: number | null;
  /** Pass criterion for a lesson run, or null outside a lesson. */
  passAccuracy: number | null;
  /** The next lesson on the path, or null on the last lesson and outside lessons. */
  nextLesson: { href: string; title: string } | null;
  /** The lessons index in this page's language, or null outside a lesson. */
  lessonsHref: string | null;
  mistakes: readonly Mistake[];
  /** The words the run committed, in order. */
  committed: readonly WordResult[];
  wordHistory: WordHistory;
  /** True while a pasted text is the target on screen. */
  isCustomRun: boolean;
  /** The test type recorded for this run, e.g. `time 60`. */
  testType: string;
  onRestart: () => void;
  onNext: () => void;
  onUseBuiltin: () => void;
  /** Start a short drill from the missed words, or null when it is not offered. */
  onPracticeMistakes: (() => void) | null;
}

export default function PracticeResults({
  lang,
  numerals,
  stats,
  finalSamples,
  failReason,
  previousBest,
  passAccuracy,
  nextLesson,
  lessonsHref,
  mistakes,
  committed,
  wordHistory,
  isCustomRun,
  testType,
  onRestart,
  onNext,
  onUseBuiltin,
  onPracticeMistakes,
}: Props) {
  const t = useTranslations(lang);
  const chart = speedSeries(finalSamples, stats.wpm);

  return (
    <section
      aria-labelledby="results-heading"
      class="mt-6 rounded-card border border-border bg-surface p-6"
    >
      <h2 id="results-heading" class="text-sm font-semibold uppercase tracking-wide text-muted">
        {t("results.heading")}
      </h2>

      {failReason !== null && (
        <p
          role="status"
          class="mt-3 rounded-card border border-wrong/40 bg-surface-2 px-4 py-2.5 text-sm font-medium text-text"
        >
          {failReason === "wpm" ? t("results.failedWpm") : t("results.failedAccuracy")}
        </p>
      )}

      {passAccuracy !== null && (
        <p
          role="status"
          class={`mt-3 rounded-card border px-4 py-2.5 text-sm font-medium text-text ${
            stats.accuracy >= passAccuracy
              ? "border-accent/40 bg-accent-soft"
              : "border-accent-2/40 bg-surface-2"
          }`}
        >
          {stats.accuracy >= passAccuracy ? t("lesson.passed") : t("lesson.failed")}
        </p>
      )}

      {previousBest !== null && stats.wpm > previousBest && (
        <p
          role="status"
          class="mt-3 rounded-card border border-accent/40 bg-accent-soft px-4 py-2.5 text-sm font-medium text-text"
        >
          {t("results.newBest")}{" "}
          <span class="font-semibold tabular-nums">
            {formatNumeral(previousBest, numerals)} WPM
          </span>
        </p>
      )}

      <div class="mt-4 flex flex-wrap items-end gap-x-8 gap-y-4">
        <div>
          <div class="text-5xl font-semibold tabular-nums leading-none text-accent">
            {formatNumeral(stats.wpm, numerals)}
          </div>
          <div class="mt-1 text-xs font-medium uppercase tracking-wide text-muted">
            {t("results.wpm")}
          </div>
        </div>
        <Stat label={t("results.accuracy")} value={`${formatNumeral(stats.accuracy, numerals)}%`} />
        <Stat
          label={t("results.time")}
          value={formatNumeral(formatDuration(stats.elapsedMs), numerals)}
        />
        <Stat label={t("results.kpm")} value={formatNumeral(stats.kpm, numerals)} />
        <Stat
          label={t("results.words")}
          value={`${stats.correctWords} ${t("results.correct").toLowerCase()} · ${stats.incorrectWords} ${t(
            "results.incorrect",
          ).toLowerCase()}`}
        />
        <Stat label={t("results.corrected")} value={String(stats.correctedMistakes)} />
        <Stat
          label={t("results.consistency")}
          value={`${formatNumeral(consistency(finalSamples), numerals)}%`}
        />
      </div>

      {chart.length >= 2 && (
        <div class="mt-5 border-t border-border pt-4">
          <h3 class="text-xs font-semibold uppercase tracking-wide text-muted">
            {t("results.speedChart")}
          </h3>
          <SpeedChart
            points={chart}
            label={t("results.speedChart")}
            note={t("results.speedChartNote")}
          />
        </div>
      )}

      <div class="mt-5 border-t border-border pt-4">
        <h3 class="text-xs font-semibold uppercase tracking-wide text-muted">
          {t("results.mistakes")}
        </h3>
        {mistakes.length === 0 ? (
          <p class="mt-2 text-sm text-muted">{t("results.noMistakes")}</p>
        ) : (
          <ul class="mt-2 grid gap-2">
            {mistakes.slice(0, 8).map((mistake) => (
              <li
                key={mistake.wordIndex}
                class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
              >
                <span lang="bn" class="font-bangla text-xs text-muted">
                  {mistake.target}
                </span>
                <span class="text-xs text-muted">
                  {t("results.expected")}{" "}
                  <span lang="bn" class="font-bangla font-medium text-correct">
                    {mistake.expected ?? "—"}
                  </span>
                </span>
                <span class="text-xs text-muted">
                  {t("results.typed")}{" "}
                  <span lang="bn" class="font-bangla font-medium text-wrong">
                    {mistake.actual ?? "—"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {wordHistory !== "off" && committed.length > 0 && (
        <div class="mt-5 border-t border-border pt-4">
          <h3 class="text-xs font-semibold uppercase tracking-wide text-muted">
            {t("results.history")}
          </h3>
          <p
            lang="bn"
            class="mt-2 flex flex-wrap gap-x-2 gap-y-1 font-bangla text-sm leading-relaxed"
          >
            {committed.slice(-WORD_HISTORY_ROWS).map((word, index) => (
              <span key={index} class={word.correct ? "text-muted" : "text-wrong"}>
                {word.target}
              </span>
            ))}
          </p>
        </div>
      )}

      <p class="mt-4 text-xs leading-relaxed text-muted">
        {t("results.definitionWpm")} {t("results.definitionAccuracy")}
      </p>

      <div class="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRestart}
          class="rounded-control bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-opacity duration-150 ease-out hover:opacity-90"
        >
          {t("results.retry")}
        </button>
        {!isCustomRun ? (
          <button
            type="button"
            onClick={onNext}
            class="rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text transition-colors duration-150 ease-out hover:bg-surface-2"
          >
            {passAccuracy === null ? t("results.newText") : t("lesson.nextDrill")}
          </button>
        ) : (
          <button
            type="button"
            onClick={onUseBuiltin}
            class="rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text transition-colors duration-150 ease-out hover:bg-surface-2"
          >
            {t("custom.useBuiltin")}
          </button>
        )}

        {nextLesson !== null && (
          <a
            href={nextLesson.href}
            class="rounded-control border border-accent/40 bg-accent-soft px-4 py-2 text-sm font-medium text-text transition-opacity duration-150 ease-out hover:opacity-90"
          >
            {t("lesson.nextLesson")}:{" "}
            <span
              lang={lang === "bn" ? "bn" : undefined}
              class={lang === "bn" ? "font-bangla" : undefined}
            >
              {nextLesson.title}
            </span>{" "}
            <span aria-hidden="true">→</span>
          </a>
        )}

        {onPracticeMistakes !== null && mistakes.length > 0 && (
          <button
            type="button"
            onClick={onPracticeMistakes}
            class="rounded-control border border-accent/40 bg-accent-soft px-4 py-2 text-sm font-medium text-text transition-colors duration-150 ease-out hover:opacity-90"
          >
            {t("results.practiceMistakes")}
          </button>
        )}

        {/* A shareable PNG of this run, painted locally in the browser. */}
        <ShareResult
          label={t("results.share")}
          data={{
            wpm: stats.wpm,
            kpm: stats.kpm,
            accuracy: stats.accuracy,
            consistency: consistency(finalSamples),
            elapsedMs: stats.elapsedMs,
            testType,
            mistakes: mistakes.map((mistake) => ({
              target: mistake.target,
              expected: mistake.expected ?? "",
              typed: mistake.actual ?? "",
            })),
            lang,
            numerals,
          }}
        />

        {lessonsHref !== null && (
          <a
            href={lessonsHref}
            class="self-center px-2 py-2 text-sm font-medium text-accent transition-opacity duration-150 ease-out hover:opacity-80"
          >
            {t("lesson.allLessons")}
          </a>
        )}
      </div>
    </section>
  );
}
