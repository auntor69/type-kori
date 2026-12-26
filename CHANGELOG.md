# Changelog

All notable changes to Type Kori are recorded in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- The live practice stream and the typing game now draw from an everyday bank
  of 1,124 Bangla words, built from the curated everyday list
  (`content/common-words.json`) and the plain words of the practice sentences.
  The practice sentences alone held 132 distinct words and only 39 in the easy
  set; the bank is split by word shape: 782 easy (no conjunct, up to three
  clusters), 113 medium (no conjunct, longer) and 229 hard (with a conjunct).
  Every word of the bank is checked to be typeable in built-in phonetic mode.
- The typing game's three speeds draw from matching buckets: easy words on
  easy, medium words on normal, the whole bank on hard.
- Results screen: a speed chart of the run's per-second samples, closed with
  the final average and drawn by the same hand-rolled SVG chart the progress
  page uses.
- Lessons index: each card now shows the learner's own mark — **Passed** with
  the best accuracy, or **Best** accuracy for a lesson attempted but not yet
  passed.
- Lesson pages: previous and next lesson links, with the lesson names, at the
  foot of the page.
- Lesson results: a **Next lesson** link with the next lesson's name and an
  **All lessons** link; both appear on lesson pages only, and the last lesson
  keeps just the link to the index.
- Lessons index: a **Start here** pill marks the first lesson whose pass
  criterion is still open. A fresh browser starts at lesson 1; when every
  lesson is passed, no card is marked.
- Game: a personal best score for each speed, kept in local storage, carried
  by the backup file, shown under the controls and on the round-over card, and
  marked **New best!** when a round beats it.

### Changed

- The live word bank is now prebuilt at build time (`bun run build:wordbank` →
  `src/content/word-bank.json`; CI checks it is current with
  `bun run check:wordbank`), so the practice island loads it instead of
  classifying 1,124 words at startup. The file is 25.7 kB raw and 4.9 kB gzip.
- The 196 flag theme palettes are now derived on first use instead of at module
  load. Id validation reads the flag table, a stored flag theme builds only its
  own palette, and the command palette and the settings drawer build the full
  theme catalogue only when they open. On the home page this removed the flag
  palette work from every visit's startup.
- On phones the live practice stream is a compact window: 10 words at first,
  then a 12-word window that keeps the active word third, and the words area
  reserves four lines. The stats below stay in place while the words arrive,
  including while the fallback font is on screen. Fixed targets (lessons,
  custom texts, weak-key drills) keep the full window.

## [0.1.0] — 2026-12-23

First public release of the static Bangla typing trainer
(<https://typekori.vercel.app>). No backend, no account, no tracker: progress,
settings and pasted texts live in `localStorage`. Code, grammar and original
content are MIT/CC0; the vendored LibreOffice `bn_BD` word list under
`content/dictionary/` is GPL-2.0-only data (see its `NOTICE.md`).

### Added

- Practice page: endless word stream, timed runs (15/30/60/120 s), word goals
  (10/25/50/100), zen mode and custom text, with live WPM, accuracy, time, KPM
  and combo.
- Live random practice: every visit draws its own first run in the browser with
  a fresh random seed, and every new test takes a fresh random seed. No two
  visitors start on the same words, and no shared preset first text is sent.
- Two input modes: the system keyboard (any installed Bangla layout) and an
  opt-in built-in phonetic preview with an on-screen key hint. The hint walks a
  spelling that reaches the target word instead of guessing from half-typed
  output.
- Own grammar for the phonetic conventions (`src/engine/input/phonetic-rules.json`)
  with provenance per row, plus an on-demand word list index built from the
  LibreOffice Bengali word list, the project's own vocabulary and a curated list
  of everyday Roman spellings (`content/common-words.json`).
- Typing engine: own grapheme-cluster splitter, word-by-word comparison,
  word/keystroke/accuracy/consistency metrics and a pure session state machine.
- Twenty-four lessons with a 90% pass criterion: the twelve of the original
  path, six everyday lessons (everyday words, family and people, market and
  numbers, time and dates, study and work, short paragraphs) and six advanced
  lessons (punctuation and sentences, numbers and dates, conversation,
  applications and notices, and two sets of long job-test passages) — 76 drills
  in total; plus weak-key, mistake-notebook, adaptive and daily-challenge
  drills. 35 practice texts in total.
- Custom text library (up to 20 named passages) with digit repair, and
  shareable test links.
- Results action **Practice missed words**: starts a short drill from the words the
  finished run got wrong (not shown inside a lesson, which has its own drills).
- Five-minute test chip (300 s) for job-test practice.
- Typing game (`/game`) with three speeds, lives and reduced-motion list view.
- Progress page: personal bests per test type, 21 badges, streaks, most-missed
  clusters, miss-rate heat grid, run detail view, JSON export/import/reset.
- 261 contrast-checked themes (65 built-in and one per country flag), command
  palette (`Ctrl+K`) and command line (`Ctrl+/`), funbox modes.
- Bilingual UI (Bangla and English mirrors under `/en/`), guides, FAQ with
  `FAQPage` structured data, keyboard guide generated from the grammar.
- Offline PWA: hand-written service worker, manifest, per-page social cards,
  sitemap with `hreflang`, canonical URLs.
- Gates: typecheck, unit tests, script tests, content validation, dictionary
  freshness, attribution guard, axe over every built page, and the
  headless-browser layout/hydration check.
- Lint and format gate: oxlint and Prettier, run in CI.
- `CHANGELOG.md` and package version `0.1.0`.

### Changed

- The phonetic word list now carries 11,896 spellings (385 KiB, fetched
  only when built-in phonetic mode is used). The vendored LibreOffice `bn_BD`
  dictionary is back beside the project's own words, and 697 of 1,149 curated
  everyday spellings (`bazar` → বাজার, `bari` → বাড়ি, `amra` → আমরা, `korte` →
  করতে, `shikkha` → শিক্ষা) win
  over the rules so real typing gives the common word. An entry the rules already
  spell right is skipped to keep the index small.

### Fixed

- The result share card now renders digits in Bengali numerals when the reader
  chose that style; the `numerals` field was stored but never read.
- The practice key handler no longer reads the first render's sound setting or
  session, which stopped the wrong-script and wrong-word blips from playing.
- The home page no longer gives every visitor the same first text: it draws
  fresh random words in the browser on load instead of shipping a shared preset.
- The dev server binds loopback (`127.0.0.1`) for a local run and all
  interfaces only when `PORT` is set for a hosted preview.

### Known gaps

- Every Bangla practice text, lesson drill and phonetic rule still awaits
  native-speaker review (`docs/VERIFY.md`); `bun run validate:text --strict`
  fails on purpose until then.
- The Safari/macOS cross-browser pass and the Search Console submission are
  owner tasks; Chromium is covered by the automated layout check.
