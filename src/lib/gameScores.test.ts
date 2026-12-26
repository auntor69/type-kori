import { describe, expect, it } from "vitest";

import {
  GAME_SCORES_KEY,
  loadGameScores,
  parseGameScores,
  recordGameScore,
  saveGameScores,
} from "./gameScores";
import { createMemoryStorage } from "./storage";

describe("game best scores", () => {
  it("keeps one valid number per speed and drops anything else", () => {
    expect(parseGameScores(null)).toEqual({});
    expect(parseGameScores("nope")).toEqual({});

    expect(
      parseGameScores({
        easy: 12,
        normal: 30.6,
        hard: 7.2,
        impossible: 99,
        slow: -4,
        "": 3,
      }),
    ).toEqual({ easy: 12, normal: 31, hard: 7 });

    expect(parseGameScores({ easy: "12", normal: null, hard: Number.NaN })).toEqual({});
    expect(parseGameScores([1, 2, 3])).toBeDefined();
  });

  it("saves and loads the record", () => {
    const storage = createMemoryStorage();
    expect(loadGameScores(storage)).toEqual({});

    expect(saveGameScores({ easy: 5, hard: 40 }, storage)).toBe(true);
    expect(loadGameScores(storage)).toEqual({ easy: 5, hard: 40 });
    expect(storage.getItem(GAME_SCORES_KEY)).toContain('"hard":40');
  });

  it("keeps the first score as the best and reports it", () => {
    const storage = createMemoryStorage();
    const first = recordGameScore("normal", 24, storage);

    expect(first.newBest).toBe(true);
    expect(first.best).toBe(24);
    expect(first.scores).toEqual({ normal: 24 });
  });

  it("replaces the best only with a strictly higher score", () => {
    const storage = createMemoryStorage();
    recordGameScore("normal", 24, storage);

    const equal = recordGameScore("normal", 24, storage);
    expect(equal.newBest).toBe(false);
    expect(equal.best).toBe(24);

    const lower = recordGameScore("normal", 10, storage);
    expect(lower.newBest).toBe(false);
    expect(lower.best).toBe(24);
    expect(loadGameScores(storage)).toEqual({ normal: 24 });

    const higher = recordGameScore("normal", 31, storage);
    expect(higher.newBest).toBe(true);
    expect(higher.best).toBe(31);
    expect(loadGameScores(storage)).toEqual({ normal: 31 });
  });

  it("keeps a separate record for each speed", () => {
    const storage = createMemoryStorage();
    recordGameScore("easy", 50, storage);
    recordGameScore("hard", 12, storage);

    expect(loadGameScores(storage)).toEqual({ easy: 50, hard: 12 });
    expect(recordGameScore("easy", 20, storage).scores).toEqual({ easy: 50, hard: 12 });
  });

  it("never calls a zero or invalid score a new best", () => {
    const storage = createMemoryStorage();
    const zero = recordGameScore("easy", 0, storage);
    expect(zero.newBest).toBe(false);
    expect(zero.best).toBe(0);
    expect(loadGameScores(storage)).toEqual({});

    const bad = recordGameScore("easy", Number.NaN, storage);
    expect(bad.newBest).toBe(false);
    expect(bad.best).toBe(0);
    expect(loadGameScores(storage)).toEqual({});
  });
});
