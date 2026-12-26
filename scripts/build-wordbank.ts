/*
 * Build — and audit — the live word bank the practice stream and the game draw.
 *
 * The bank is a pure function of two content sources: the Bangla side of
 * `content/common-words.json` (the everyday spellings built-in mode already
 * knows) and the plain words of the practice sentences. Classifying them means
 * normalizing and cluster-splitting more than a thousand words, which is cheap
 * once and expensive on every page load, so the result is written to
 * `src/content/word-bank.json` and committed:
 *
 *   bun scripts/build-wordbank.ts            (write the file)
 *   bun scripts/build-wordbank.ts --check    (exit 1 if out of date)
 *
 * `bun run build` regenerates the bank before Astro builds, so it cannot drift
 * from the content, and `--check` is what CI runs when it must not rewrite the
 * working tree. A unit test also compares the shipped file against a fresh
 * classification, so `bun run test` catches the same drift without the script.
 *
 * The pure half lives in `src/content/vocabulary.ts`; this file is only the
 * file handling and the report.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { practiceTexts } from "../src/content/texts.ts";
import { classifyWords } from "../src/content/vocabulary.ts";
import { splitWords } from "../src/engine/unicode.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const COMMON = resolve(ROOT, "content/common-words.json");
const OUT = resolve(ROOT, "src/content/word-bank.json");

interface CommonWordsFile {
  entries: [string, string][];
}

/** The exact text `src/content/word-bank.json` should hold, newline included. */
export function buildWordBankJson(): string {
  const parsed = JSON.parse(readFileSync(COMMON, "utf8")) as CommonWordsFile;
  const candidates = [
    ...parsed.entries.map(([, bangla]) => bangla),
    ...practiceTexts.flatMap((text) => splitWords(text.text)),
  ];
  return `${JSON.stringify(classifyWords(candidates), null, 2)}\n`;
}

function countsOf(json: string): string {
  const bank = JSON.parse(json) as { easy: string[]; medium: string[]; hard: string[] };
  const total = bank.easy.length + bank.medium.length + bank.hard.length;
  return `${String(total)} words (${String(bank.easy.length)} easy, ${String(bank.medium.length)} medium, ${String(bank.hard.length)} hard)`;
}

const path = relative(ROOT, OUT);

if (process.argv.includes("--check")) {
  let current: string | null = null;
  try {
    current = readFileSync(OUT, "utf8");
  } catch {
    current = null;
  }
  if (current === null) {
    console.error(`\n${path} is missing: run bun run build:wordbank`);
    process.exit(1);
  }
  if (current !== buildWordBankJson()) {
    console.error(`\n${path} is out of date: run bun run build:wordbank`);
    process.exit(1);
  }
  console.log(`word bank up to date: ${countsOf(current)}`);
} else {
  const next = buildWordBankJson();
  writeFileSync(OUT, next);
  console.log(`word bank written to ${path}: ${countsOf(next)}`);
}
