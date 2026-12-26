/**
 * Game best scores: one personal best per speed, kept beside the rest of the
 * progress and carried by the backup file. Nothing here is shared or sent
 * anywhere; a score is a local record of what this browser has seen.
 */

import type { GameLevel } from "./game";
import {
  STORAGE_PREFIX,
  availableStorage,
  readJson,
  writeJson,
  type StorageAdapter,
} from "./storage";

export const GAME_SCORES_KEY = `${STORAGE_PREFIX}game`;

/** The speeds the game offers. Checked here, rather than by importing the
 * game's rulebook, so the backup and progress code — which the practice island
 * loads — does not pull the game engine into its bundle. */
const LEVELS: readonly string[] = ["easy", "normal", "hard"];

function isScoreLevel(value: string): value is GameLevel {
  return LEVELS.includes(value);
}

/** Best score for each speed. A missing speed has never been finished. */
export type GameScoreMap = Partial<Record<GameLevel, number>>;

export function parseGameScores(raw: unknown): GameScoreMap {
  if (typeof raw !== "object" || raw === null) return {};

  const map: GameScoreMap = {};
  for (const [level, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!isScoreLevel(level)) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) continue;
    map[level] = Math.round(value);
  }
  return map;
}

export function loadGameScores(storage: StorageAdapter = availableStorage()): GameScoreMap {
  return readJson(GAME_SCORES_KEY, parseGameScores, storage) ?? {};
}

export function saveGameScores(
  map: GameScoreMap,
  storage: StorageAdapter = availableStorage(),
): boolean {
  return writeJson(GAME_SCORES_KEY, map, storage);
}

export interface GameScoreResult {
  /** The record after the round. */
  scores: GameScoreMap;
  /** The best score for the played speed after this round. */
  best: number;
  /** True when the round beat the old best; a zero score never does. */
  newBest: boolean;
}

/**
 * Fold a finished round into the record. Only a strictly higher score replaces
 * the stored best; the score is rounded and clamped so a stray value can never
 * write a negative or fractional record.
 */
export function recordGameScore(
  level: GameLevel,
  score: number,
  storage: StorageAdapter = availableStorage(),
): GameScoreResult {
  const scores = loadGameScores(storage);
  const clean = Number.isFinite(score) ? Math.max(0, Math.round(score)) : 0;
  const previous = scores[level] ?? 0;
  const newBest = clean > previous;

  if (newBest) {
    scores[level] = clean;
    saveGameScores(scores, storage);
  }

  return { scores, best: Math.max(previous, clean), newBest };
}
