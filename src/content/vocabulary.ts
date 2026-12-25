/**
 * The live word bank: every word the free-practice stream and the typing game
 * can draw.
 *
 * The practice sentences alone were too thin a source. Thirty-five short
 * passages hold only 132 distinct words, and 39 of them in the easy set, so a
 * "live random" test repeated the same handful of words within a line or two.
 * The app already ships a much larger everyday vocabulary:
 * `content/common-words.json` lists 1,149 Roman spellings with the common
 * Bangla word each one means (1,072 distinct words), and the same file builds
 * the correction index built-in mode reads, so every one of those words is
 * typeable there. That list plus the plain words of the practice sentences is
 * the bank now.
 *
 * A word's difficulty is a property of its shape, not of the passage it came
 * from. Short words with no conjunct are easy, longer words without one are
 * medium, and a word with a conjunct (a hasanta joining two consonants) is
 * hard — the hardest thing to type in Bangla. The rule is a pure function and
 * the tests pin the bucket sizes, so no difficulty can silently empty.
 */

import commonWords from "../../content/common-words.json";
import type { Difficulty } from "../engine/text/provider";
import {
  HASANTA,
  classifyCodePoint,
  normalizeText,
  splitClusters,
  splitWords,
  type CharClass,
} from "../engine/unicode";
import { practiceTexts } from "./texts";

/** A simple word is one with no conjunct and at most this many clusters. */
export const EASY_MAX_CLUSTERS = 3;

/** The character kinds a plain word may contain: letters, signs and joiners. */
const WORD_KINDS: readonly CharClass[] = [
  "independent-vowel",
  "consonant",
  "vowel-sign",
  "syllable-mark",
  "hasanta",
  "nukta",
  "joiner",
];

/**
 * A plain word is Bangla letters, vowel signs, marks and joiners only — no
 * digits, no punctuation, no spaces. Sentence punctuation would fight the
 * punctuation funbox, and a number is a funbox twist rather than a word.
 */
export function isPlainWord(word: string): boolean {
  if (word.length === 0) return false;
  for (const character of word) {
    const kind = classifyCodePoint(character.codePointAt(0) as number);
    if (!WORD_KINDS.includes(kind)) return false;
  }
  return true;
}

/** The structural difficulty of one word: see the file comment. */
export function wordDifficulty(word: string): Difficulty {
  if (word.includes(HASANTA)) return "hard";
  return splitClusters(word).length <= EASY_MAX_CLUSTERS ? "easy" : "medium";
}

interface CommonWordsFile {
  entries: [string, string][];
}

/** The Bangla side of the curated everyday spellings, in file order. */
function curatedWords(): string[] {
  const parsed = commonWords as unknown as CommonWordsFile;
  return parsed.entries.map(([, bangla]) => bangla);
}

/** The plain-word tokens of every shipped practice sentence. */
function practicedWords(): string[] {
  const words: string[] = [];
  for (const text of practiceTexts) words.push(...splitWords(text.text));
  return words;
}

type WordBank = Record<Difficulty | "all", readonly string[]>;

let cachedBank: WordBank | null = null;

function buildBank(): WordBank {
  const easy: string[] = [];
  const medium: string[] = [];
  const hard: string[] = [];
  const seen = new Set<string>();

  for (const candidate of [...curatedWords(), ...practicedWords()]) {
    const word = normalizeText(candidate);
    if (!isPlainWord(word) || seen.has(word)) continue;
    seen.add(word);

    const bucket = wordDifficulty(word);
    if (bucket === "easy") easy.push(word);
    else if (bucket === "medium") medium.push(word);
    else hard.push(word);
  }

  return { easy, medium, hard, all: [...easy, ...medium, ...hard] };
}

/**
 * The words a run at this difficulty may draw, each listed once. Every bucket
 * is a slice of one curated bank, so changing the difficulty changes the
 * shapes on screen without changing where the words come from.
 */
export function streamVocabulary(difficulty: Difficulty | "all"): readonly string[] {
  cachedBank ??= buildBank();
  return cachedBank[difficulty];
}
