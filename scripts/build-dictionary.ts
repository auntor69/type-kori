/*
 * Build — and audit — the correction index the phonetic engine consults.
 *
 * The engine's grammar can spell Bangla but cannot tell a word from a near-miss,
 * and its rule table alone can spell a few of the words it teaches wrongly. This
 * script turns the app's own vocabulary — every word of the shipped practice
 * texts and lesson drills (`targetWords()`) — into the index the engine reads,
 * and it reports what it rejected and why, because the rejections are the useful
 * part: every word the grammar cannot spell is a place built-in mode would fail
 * a learner, and the report groups them so the grammar can be fixed in the order
 * that matters.
 *
 * There is no third-party word list behind this index. It is derived only from
 * content this project owns, so it carries the project's own licence. Only
 * corrections ship: a spelling whose rule output is already a real word is left
 * alone, because preferring the other word would be a guess with no frequency
 * data behind it.
 *
 *   bun scripts/build-dictionary.ts [--out <file>] [--audit]
 *   bun scripts/build-dictionary.ts --check      (exit 1 if out of date)
 *
 * The index is written to `public/dictionary/bn.txt` and committed, because the
 * app fetches it at run time: the dev server has to serve it, and hosting must
 * not need a build step of its own. `bun run build` regenerates it first, so it
 * cannot drift, and `--check` is what CI runs when it must not silently rewrite.
 *
 * The pure half lives in `src/engine/input/phoneticDictionary.ts`; this file is
 * the file handling and the report.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { targetWords } from "../src/content/targetWords.ts";
import {
  buildDictionary,
  compileInverse,
  invertWord,
  isSpellableAlphabet,
  serializeDictionary,
  type BuildResult,
  type DictionaryEntry,
} from "../src/engine/input/phoneticDictionary.ts";
import { loadGrammar, transliterate } from "../src/engine/input/phonetic.ts";
import { normalizeText, splitClusters } from "../src/engine/unicode.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");

/** Where the generated index is written, relative to the project root. */
const DEFAULT_OUT = "public/dictionary/bn.txt";

export interface Audit {
  build: BuildResult;
  /** The grammar's failure modes, commonest first. */
  failures: { cluster: string; roman: string; word: string; count: number }[];
  /** Spellings that are two or more words — where the list earns its keep. */
  collisions: { roman: string; words: string[] }[];
  /**
   * Entries the list can act on: the rules' own output for that spelling is not
   * a word, so the list's spelling is a correction rather than a preference.
   */
  rescued: DictionaryEntry[];
  /**
   * Entries the list must leave alone: the rules already produce a real word
   * from that spelling, and choosing the other one would be a guess with no
   * frequency data behind it.
   */
  resolved: DictionaryEntry[];
}

/**
 * The first cluster where the engine's own output diverges from the word.
 *
 * Naming the cluster rather than the word is what makes the report actionable:
 * a few clusters account for most of the failures, and the cluster is the thing
 * a grammar row would have to change.
 */
function firstDivergence(word: string, ruled: string): string {
  const wanted = splitClusters(word);
  const produced = splitClusters(ruled);
  for (let index = 0; index < Math.max(wanted.length, produced.length); index += 1) {
    const want = wanted[index] ?? "(end)";
    const got = produced[index] ?? "(end)";
    if (want !== got) return `${want}≠${got}`;
  }
  return "(none)";
}

/** Build the index from a vocabulary and gather the report as it goes. */
export function audit(words: Iterable<string>): Audit {
  const grammar = loadGrammar();
  const table = compileInverse(grammar);
  const ruled = (roman: string) =>
    transliterate(roman, { grammar: { ...grammar, dictionary: [] } });

  const raw = [...new Set([...words].map(normalizeText))].filter((word) => word !== "");
  const build = buildDictionary(raw, grammar);

  const failureCounts = new Map<
    string,
    { cluster: string; roman: string; word: string; count: number }
  >();
  for (const word of raw) {
    if (!isSpellableAlphabet(word)) continue;
    const roman = invertWord(word, table);
    if (roman === null) continue;
    if (ruled(roman) === word) continue;
    const cluster = firstDivergence(word, ruled(roman));
    const found = failureCounts.get(cluster);
    if (found === undefined) {
      failureCounts.set(cluster, { cluster, roman, word, count: 1 });
    } else {
      found.count += 1;
    }
  }

  // `known` is the whole built list, not only the entry being judged: a spelling
  // may produce a word that lives under a different spelling, and that still
  // means the rules produced something real and the list has no business
  // overriding it.
  const known = new Set(build.words);
  const collisions = build.entries
    .filter((entry) => entry.words.length > 1)
    .sort((a, b) => b.words.length - a.words.length);

  const rescued: DictionaryEntry[] = [];
  const resolved: DictionaryEntry[] = [];
  for (const entry of build.entries) {
    if (known.has(ruled(entry.roman))) resolved.push(entry);
    else rescued.push(entry);
  }

  return {
    build,
    failures: [...failureCounts.values()].sort((a, b) => b.count - a.count),
    collisions,
    rescued,
    resolved,
  };
}

function sizes(entries: DictionaryEntry[]): string {
  const serialized = serializeDictionary(entries);
  const bytes = Buffer.byteLength(serialized, "utf8");
  const gzipped = gzipSync(serialized).length;
  return `${(bytes / 1024).toFixed(1)} KiB raw, ${(gzipped / 1024).toFixed(1)} KiB gzip`;
}

function report(result: Audit): void {
  const { build } = result;

  console.log(`vocabulary        ${build.stats.input} words (the app's own texts and drills)`);
  console.log(`  kept            ${build.stats.kept}`);
  console.log(`  not spellable   ${build.stats.rejectedAlphabet}`);
  console.log(`  not typeable    ${build.stats.rejectedUntypeable}`);
  console.log(`spellings         ${build.entries.length}`);
  console.log(`ambiguous         ${result.collisions.length}`);
  console.log(`whole index       ${sizes(build.entries)}`);

  console.log(`\nof those spellings:`);
  console.log(`  a correction    ${result.rescued.length}   ${sizes(result.rescued)}`);
  console.log(
    `  a preference    ${result.resolved.length}   (rules already spell a real word; not shipped)`,
  );

  if (result.collisions.length > 0) {
    console.log("\nTwo words, one spelling — what the list can see and a rule table cannot:");
    for (const entry of result.collisions.slice(0, 6)) {
      console.log(`  ${entry.roman}  ${entry.words.join("  ")}`);
    }
  }

  if (result.rescued.length > 0) {
    console.log("\nSpellings the list corrects (rules produce a non-word):");
    for (const entry of result.rescued.slice(0, 6)) {
      const ruled = transliterate(entry.roman, { grammar: { ...loadGrammar(), dictionary: [] } });
      console.log(`  ${entry.roman}  rules ${ruled} → list ${entry.words.join("  ")}`);
    }
  }

  if (result.failures.length > 0) {
    console.log("\nWords the grammar cannot spell, by the cluster that diverges:");
    for (const failure of result.failures.slice(0, 12)) {
      console.log(
        `  ${String(failure.count).padStart(6)}  ${failure.cluster}  ${failure.word} (${failure.roman})`,
      );
    }
  }
}

function main(argv: string[]): number {
  const flag = (name: string): string | null => {
    const at = argv.indexOf(name);
    return at === -1 ? null : (argv[at + 1] ?? null);
  };

  const outArg = flag("--out");
  const auditOnly = argv.includes("--audit");
  const out = auditOnly ? null : resolve(ROOT, outArg ?? DEFAULT_OUT);

  const result = audit(targetWords());
  report(result);

  const serialized = serializeDictionary(result.rescued);

  // A committed index can go stale; this is how CI says so instead of the build
  // quietly rewriting the file a reviewer never saw.
  if (argv.includes("--check")) {
    const path = out ?? resolve(ROOT, DEFAULT_OUT);
    let actual: string | null = null;
    try {
      actual = readFileSync(path, "utf8");
    } catch {
      actual = null;
    }
    if (actual === null) {
      console.error(`\n${path} is missing: run bun run build:dictionary`);
      return 1;
    }
    if (actual !== serialized) {
      console.error(`\n${path} is out of date: run bun run build:dictionary`);
      return 1;
    }
    console.log(`\n${path} is up to date (${result.rescued.length} spellings)`);
    return 0;
  }

  if (out !== null) {
    mkdirSync(dirname(out), { recursive: true });
    // Only the corrections ship: an entry the rules already resolve cannot change
    // anything, and shipping it would be dead weight.
    writeFileSync(out, serialized, "utf8");
    const kib = Buffer.byteLength(serialized, "utf8") / 1024;
    console.log(`\nwrote ${out} (${result.rescued.length} spellings, ${kib.toFixed(0)} KiB)`);
  }

  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
