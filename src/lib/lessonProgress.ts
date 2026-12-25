/**
 * Lesson results: the best accuracy and speed for each lesson, and whether its
 * pass criterion has been met.
 *
 * This lives apart from the rest of `progress.ts` so a content page that only
 * wants to show lesson progress — the lessons index — can read the record
 * without loading the run-history, custom-text and backup code as well.
 * `progress.ts` re-exports everything here, so callers that already import it
 * need no change.
 */

import {
  STORAGE_PREFIX,
  availableStorage,
  readJson,
  writeJson,
  type StorageAdapter,
} from "./storage";

export const LESSONS_KEY = `${STORAGE_PREFIX}lessons`;

/** One lesson's best result, as Section 9 sketches it. */
export interface LessonProgress {
  bestAccuracy: number;
  bestWpm: number;
  /** When the pass criterion was first met, or null while it has not been. */
  completedAt: number | null;
}

export type LessonProgressMap = Record<string, LessonProgress>;

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function parseLessonProgress(raw: unknown): LessonProgressMap {
  if (typeof raw !== "object" || raw === null) return {};

  const map: LessonProgressMap = {};
  for (const [lessonId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (lessonId.length === 0) continue;
    if (typeof value !== "object" || value === null) continue;

    const entry = value as Partial<LessonProgress>;
    if (!isCount(entry.bestAccuracy) || !isCount(entry.bestWpm)) continue;
    map[lessonId] = {
      bestAccuracy: Math.max(0, entry.bestAccuracy),
      bestWpm: Math.max(0, entry.bestWpm),
      completedAt: isCount(entry.completedAt) ? entry.completedAt : null,
    };
  }
  return map;
}

export function loadLessonProgress(
  storage: StorageAdapter = availableStorage(),
): LessonProgressMap {
  return readJson(LESSONS_KEY, parseLessonProgress, storage) ?? {};
}

export function saveLessonProgress(
  map: LessonProgressMap,
  storage: StorageAdapter = availableStorage(),
): boolean {
  return writeJson(LESSONS_KEY, map, storage);
}

/**
 * Fold one finished lesson run into the record: keep the better numbers, and stamp
 * `completedAt` the first time the pass criterion is met.
 */
export function recordLessonResult(
  lessonId: string,
  result: { accuracy: number; wpm: number; passed: boolean; at: number },
  storage: StorageAdapter = availableStorage(),
): LessonProgressMap {
  const map = loadLessonProgress(storage);
  const current = map[lessonId];

  map[lessonId] = {
    bestAccuracy: Math.max(current?.bestAccuracy ?? 0, result.accuracy),
    bestWpm: Math.max(current?.bestWpm ?? 0, result.wpm),
    completedAt: current?.completedAt ?? (result.passed ? result.at : null),
  };

  saveLessonProgress(map, storage);
  return map;
}
