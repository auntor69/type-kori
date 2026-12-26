import { describe, expect, it } from "vitest";

import commonWords from "../../content/common-words.json";
import { HASANTA, splitClusters, splitWords } from "../engine/unicode";
import { practiceTexts } from "./texts";
import {
  classifyWords,
  EASY_MAX_CLUSTERS,
  isPlainWord,
  streamVocabulary,
  wordDifficulty,
} from "./vocabulary";

describe("the live word bank", () => {
  it("is plain Bangla words only, each listed once", () => {
    for (const difficulty of ["easy", "medium", "hard"] as const) {
      const words = streamVocabulary(difficulty);
      expect(new Set(words).size, difficulty).toBe(words.length);
      for (const word of words) {
        expect(isPlainWord(word), `${difficulty}: ${word}`).toBe(true);
        // No digits and no punctuation: those arrive as funbox twists instead.
        expect(/[০-৯।,?!“‘”’]/.test(word), `${difficulty}: ${word}`).toBe(false);
      }
    }
  });

  it("is large enough that a live test does not run out of words", () => {
    expect(streamVocabulary("easy").length).toBeGreaterThan(500);
    expect(streamVocabulary("medium").length).toBeGreaterThan(50);
    expect(streamVocabulary("hard").length).toBeGreaterThan(100);
    expect(streamVocabulary("all").length).toBeGreaterThan(1000);
  });

  it("puts every word in exactly one bucket, and all is their union", () => {
    const easy = streamVocabulary("easy");
    const medium = streamVocabulary("medium");
    const hard = streamVocabulary("hard");
    const all = streamVocabulary("all");

    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(easy.length + medium.length + hard.length);

    const union = new Set([...easy, ...medium, ...hard]);
    for (const word of all) expect(union.has(word), word).toBe(true);
  });

  it("splits by shape: no conjunct and short is easy, no conjunct and longer is medium, a conjunct is hard", () => {
    for (const word of streamVocabulary("easy")) {
      expect(word.includes(HASANTA), word).toBe(false);
      expect(splitClusters(word).length, word).toBeLessThanOrEqual(EASY_MAX_CLUSTERS);
    }
    for (const word of streamVocabulary("medium")) {
      expect(word.includes(HASANTA), word).toBe(false);
      expect(splitClusters(word).length, word).toBeGreaterThan(EASY_MAX_CLUSTERS);
    }
    for (const word of streamVocabulary("hard")) {
      expect(word.includes(HASANTA), word).toBe(true);
    }
  });

  it("classifies a few familiar words the way the rule says", () => {
    expect(wordDifficulty("আমি")).toBe("easy");
    expect(wordDifficulty("ভালোবাসা")).toBe("medium");
    expect(wordDifficulty("শিক্ষক")).toBe("hard");
  });

  it("keeps the plain words of the practice sentences in the bank", () => {
    const all = new Set(streamVocabulary("all"));

    for (const text of practiceTexts) {
      for (const token of text.text.split(/\s+/u)) {
        if (isPlainWord(token)) expect(all.has(token), `${text.id}: ${token}`).toBe(true);
      }
    }
    // The everyday list the built-in word index ships is in there too.
    expect(all.has("আমি")).toBe(true);
    expect(all.has("বাজার")).toBe(true);
    expect(all.has("ধন্যবাদ")).toBe(true);
  });

  it("ships the exact bank the content sources classify to", () => {
    // The app imports the generated `word-bank.json` so no page load has to
    // classify a thousand words. This is the guard that the file cannot drift
    // from its sources: `bun run build:wordbank` writes it, and a fresh run of
    // the same classification here must match it word for word, bucket for bucket.
    const entries = (commonWords as unknown as { entries: [string, string][] }).entries;
    const fresh = classifyWords([
      ...entries.map(([, bangla]) => bangla),
      ...practiceTexts.flatMap((text) => splitWords(text.text)),
    ]);

    expect([...streamVocabulary("easy")]).toEqual(fresh.easy);
    expect([...streamVocabulary("medium")]).toEqual(fresh.medium);
    expect([...streamVocabulary("hard")]).toEqual(fresh.hard);
  });
});
