# Changelog

All notable changes to Type Kori are recorded in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [0.1.0] — 2026-12-23

First public release of the static Bangla typing trainer
(<https://typekori.vercel.app>). No backend, no account, no tracker: progress,
settings and pasted texts live in `localStorage`.

### Added

- Practice page: endless word stream, timed runs (15/30/60/120 s), word goals
  (10/25/50/100), zen mode and custom text, with live WPM, accuracy, time, KPM
  and combo.
- Two input modes: the system keyboard (any installed Bangla layout) and an
  opt-in built-in phonetic preview with an on-screen key hint. The hint walks a
  spelling that reaches the target word instead of guessing from half-typed
  output.
- Own grammar for the phonetic conventions (`src/engine/input/phonetic-rules.json`)
  with provenance per row, plus an on-demand correction index of 11,221 spellings
  derived from the LibreOffice `bn_BD` word list.
- Typing engine: own grapheme-cluster splitter, word-by-word comparison,
  word/keystroke/accuracy/consistency metrics and a pure session state machine.
- Twelve lessons with a 90% pass criterion; weak-key, mistake-notebook, adaptive
  and daily-challenge drills.
- Custom text library (up to 20 named passages) with digit repair, and
  shareable test links.
- Typing game (`/game`) with three speeds, lives and reduced-motion list view.
- Progress page: personal bests per test type, 21 badges, streaks, most-missed
  clusters, miss-rate heat grid, run detail view, JSON export/import/reset.
- 261 contrast-checked themes (65 built-in and one per country flag), command
  palette (`Ctrl+K`) and command line (`Ctrl+/`), funbox modes.
- Bilingual UI (Bangla and English mirrors under `/en/`), guides, FAQ with
  `FAQPage` structured data, keyboard guide generated from the grammar.
- Offline PWA: hand-written service worker, manifest, per-page social cards,
  sitemap with `hreflang`, canonical URLs.
- Gates: typecheck, unit tests (739), script tests (32), content validation,
  dictionary freshness, attribution guard, axe over every built page, and the
  headless-browser layout/hydration check.
- Lint and format gate: oxlint and Prettier, run in CI.
- `CHANGELOG.md` and package version `0.1.0`.

### Fixed

- The result share card now renders digits in Bengali numerals when the reader
  chose that style; the `numerals` field was stored but never read.
- The practice key handler no longer reads the first render's sound setting or
  session, which stopped the wrong-script and wrong-word blips from playing.
- The dev server binds loopback (`127.0.0.1`) for a local run and all
  interfaces only when `PORT` is set for a hosted preview.

### Known gaps

- Every Bangla practice text, lesson drill and phonetic rule still awaits
  native-speaker review (`docs/VERIFY.md`); `bun run validate:text --strict`
  fails on purpose until then.
- The Safari/macOS cross-browser pass and the Search Console submission are
  owner tasks; Chromium is covered by the automated layout check.
- The vendored word list is GPL-2.0-only data while the code is MIT; see
  `content/dictionary/NOTICE.md`.
