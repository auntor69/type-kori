# Decisions

One dated line per deviation from `docs/MASTERPLAN.md` or non-obvious choice,
with the reason. Newest last.

- 2026-09-28 — Package manager is **Bun**, not npm or pnpm. The build/preview
  environment is Bun-based and manages a single committed `bun.lock`. CI uses
  `oven-sh/setup-bun`, and the two `scripts/` helpers that must run in plain Node
  are plain `.mjs` run with `node --test`.
- 2026-09-28 — The dev server does not run on the framework's default port. It
  reads `PORT` from the environment and binds to all interfaces, because the
  preview host injects the port and requires `0.0.0.0`. HMR is disabled, also a
  host requirement.
- 2026-09-28 — Fonts come from the `@fontsource-variable` packages instead of a
  hand-run `pyftsubset` pipeline. Same result (self-hosted, subset by
  `unicode-range`, WOFF2, no request to Google's servers) without adding a Python
  toolchain to a Node-only build image.
- 2026-09-28 — Tailwind CSS v4 (CSS-first `@theme` tokens, no
  `tailwind.config.js`) with the design tokens from Section 6 defined as the
  source of truth in `src/styles/tokens.css`.
- 2026-09-28 — ESLint and Prettier are deliberately **not** installed yet, to
  keep the dependency count minimal while the engine is being written. The CI
  gate is type-check + unit tests + script tests + content validation +
  attribution check + build. Lint/format is added before Phase 3 (Section 10
  requires it eventually); this line is the reminder.
- 2026-09-28 — The attribution guard's blocklist omits the bare word `cursor`.
  This project talks about the text cursor constantly (and CSS uses
  `cursor: pointer`), so a bare match produced false positives. Instead `cursor`
  only matches when the next word is an assistant- or editor-style suffix, so the
  word on its own, a `cursor: pointer` declaration and "move the cursor" all stay
  legal. Everything else from the Section 0 list is matched on word boundaries.
  See `scripts/check-attribution.mjs` and `docs/VERIFY.md`.
- 2026-09-28 — WPM and accuracy formulas are frozen exactly as written in
  Section 7.5: WPM = correct words ÷ elapsed minutes, KPM = keystrokes ÷ elapsed
  minutes, accuracy = correct clusters ÷ target clusters in committed words.
  Hand-calculated examples live in `src/engine/metrics.test.ts`.
- 2026-09-28 — **Keystrokes (for KPM) are input events plus backspaces**, not
  code points. One key press in system mode can deliver a whole conjunct, so
  counting code points would inflate KPM by the length of every conjunct. This
  keeps KPM a measure of raw effort.
- 2026-09-28 — **`Esc` restarts a run; `Tab` is left alone.** The wireframe in
  Section 5.3 lists `Tab + Enter` as restart, but that requires swallowing `Tab`,
  which would trap keyboard users inside the typing area. Accessibility is a hard
  acceptance criterion (Section 6), so `Esc` is the documented shortcut and the
  hint under the typing area says so.
- 2026-09-28 — **Zero-width joiners are compared strictly** (Section 7.3.3): text
  that uses U+200C/U+200D must be reproduced exactly. This is what the plan asks
  for, but it does mean a user who omits a joiner the target has will see the
  cluster marked wrong. Flagged in `docs/VERIFY.md` for a native speaker to
  confirm before launch; a tolerance setting can be added later if it turns out to
  be a real annoyance.
- 2026-09-28 — **The language switch is a real anchor in the header** instead of a
  control inside the settings drawer. Section 5.3 lists language in the drawer,
  but the switch has to be a crawlable link and to appear in the prerendered HTML
  for the `hreflang` mirroring to mean anything (Section 11), and a real `<a>`
  does both.
- 2026-09-28 — **The first practice text is always an `easy` one**, then *Next*
  draws from the whole library. Section 5.1 asks for a forgiving first
  impression; a first-time visitor should not land on a conjunct-heavy sentence.
- 2026-09-28 — **Unreviewed content is a warning, not a build failure, until the
  review pass exists.** Section 10 wants unreviewed content to fail the build, but
  every text is unreviewed right now, so a hard failure would block all work.
  `bun run validate:text --strict` fails on it and is switched on once
  `docs/VERIFY.md` is clear.
- 2026-09-28 — `scripts/validate-text.ts` is TypeScript run by Bun, not the
  `.mjs` named in Section 10, so that it reuses the same `validateTextSet` module
  that has unit tests instead of duplicating the rules in a second file.
- 2026-09-28 — **Phases 0, 1 and 2 were delivered in one pass** rather than one
  phase per turn. The build environment runs and shows the project after every
  turn, so stopping after Phase 0 would have presented an empty page; the plan's
  own first-week list groups them the same way. Phase 3 and later still wait for
  the owner's go-ahead.
- 2026-09-28 — **No backend of any kind**, including none of the hosted
  framework's server features: no Convex, no auth, no database. Sections 3.5 and
  20 rule them out, and everything the app needs is already in the browser.
- 2026-09-28 — **Dark mode uses the CSS `light-dark()` function** rather than a
  duplicated dark token block. One token list, and a reader without JavaScript
  still gets the theme their operating system asks for; a forced choice only sets
  `color-scheme` on the root.
- 2026-09-28 — **`InputEngine` is a pure translator** that turns one key event
  into one action (`append` / `compose` / `backspace` / `commit` / `ignore`) for
  the session reducer, instead of the stateful `EngineState` sketch in Section 7.1.
  The session owns all state, so the engine stays trivial to test. The phonetic
  engine reports the whole current word through a `compose` action rather than a
  delta, because its output changes as more keys arrive.

## Phase 3 — built-in phonetic mode

- 2026-09-28 — **The phonetic grammar is written for this project; nothing was
  copied.** Section 7.6 makes a licence check a precondition, and the check comes
  out badly: `imerfanahmed/avro-php` (the reference implementation other ports
  derive from) is **GPL-3.0**, `sarim/ibus-avro` is **MPL** (1.1 on OmicronLab's
  own page, 2.0 in the repository), and the official jQuery port `jsAvroPhonetic`
  states no licence at all. None of those can be relicensed under this project's
  MIT licence, and keeping an MPL or GPL file beside MIT code would make the
  repository mixed-licence, which contradicts Section 15. Section 0 also forbids
  acknowledging any author but the owner, and MIT requires keeping a copied work's
  copyright notice — the two rules cannot both be satisfied by vendoring a table.
  So the grammar was written from documented behaviour, every row records where it
  came from, and the sources are listed in the data file itself.
- 2026-09-28 — **The reference behaviour is dictionary-driven, so a rule engine
  cannot match it exactly.** OmicronLab's own documentation advertises a ~150,000
  word dictionary with auto-correct, and the divergence is easy to demonstrate:
  the reference spells `kemon` as কেমন (inherent vowel unwritten) but `bhalo` as
  ভালো (explicit ো). Identical Roman endings, different Bangla. No rule table can
  decide that, and shipping a dictionary is out of scope (Section 20 rejects
  runtime data of that kind, and there is no backend). Known divergences are
  recorded as failing-our-expectation tests in `src/engine/input/phonetic.test.ts`
  so they cannot be mistaken for working behaviour.
- 2026-09-28 — **Built-in mode is an opt-in preview, not the default.** Section 3.1
  says built-in mode is the default, and Phase 3's acceptance test is 200+ cases
  plus a native speaker signing off the first 100. The second half is not done, and
  the divergence above is a real defect for a learning tool: a learner who cannot
  produce the target word from the engine gets no useful practice. So `system`
  stays the default, the drawer labels built-in mode as a preview with the warning
  in plain sight, and the option exists mostly so the owner and their testers can
  exercise it to produce the sign-off data. Flip the default in
  `src/lib/settings.ts` once `docs/VERIFY.md` is clear.
- 2026-09-28 — **Every grammar row carries a `source` and a `nativeReviewed` flag,
  and a test enforces both.** A row cannot cite a source that is not declared in
  the file's own `meta.sources`, and every row must still be `nativeReviewed: false`
  until a human signs it off. The test fails the moment someone quietly marks rows
  as reviewed.

## Phase 5 — progress and persistence

- 2026-09-28 — **The system keyboard stays the default input mode, and built-in
  phonetic mode stays an opt-in preview.** Phase 3 left this open, because
  Section 3.1 names built-in mode as the default while Phase 3's acceptance test
  needs a native speaker. The owner reviewed the licence analysis and the
  dictionary divergence above and confirmed the system keyboard is the right
  default: it needs nothing installed, it works with whichever layout the user
  already has, and it makes no correctness claim the app cannot keep. Nothing in
  `src/lib/settings.ts` had to change; this line records the owner's decision so
  the deviation from Section 3.1 is not mistaken for an oversight.
- 2026-09-28 — **The v1.1 fixed-layout and on-screen-keyboard workstream is
  dropped.** Sections 3.2, 4 (v1.1), 5.3 and 7.8 plan the national layout
  (BDS 1738) and Probhat with an on-screen keyboard, finger colours and key hints.
  The owner's call is that a rendered keyboard is unnecessary: the user already
  has their own system keyboard, and System mode deliberately supports every
  layout for zero engine work. Nothing had been built for it, so this is a scope
  change only — which also means the `layout` and `sound` fields in the Section 9
  settings schema are not implemented. If the feature is ever revived, the
  interface already carries `KeyboardEvent.code` through to the engine, which is
  the first half of Section 7.8. (**Revived 2026-10-15** — see the on-screen
  keyboard entry below.)
- 2026-09-28 — **Phase 5 was built before Phase 4.** The plan works phase by
  phase. Phase 3's outstanding criterion is a native speaker signing off the first
  100 rules, and Phase 4's is 12 lessons plus ~150 native-reviewed texts; both are
  the owner's to give, and neither should be faked. Phase 5 is the one remaining
  MVP phase whose *Done when* is entirely in reach without inventing Bangla, so it
  was taken next. Nothing here blocks Phase 4, and Phase 3's sign-off can happen in
  parallel.
- 2026-09-28 — **Storage primitives moved to `src/lib/storage.ts`.** Settings,
  runs and the error map all need the same versioned-key, memory-fallback,
  defensive-JSON behaviour, so it was extracted and `settings.ts` now re-exports
  it unchanged. One behaviour was fixed on the way: the in-memory fallback now
  enumerates its own keys, so "reset all data" also works in a browser that
  refuses `localStorage` — which is exactly what Phase 5's storage-unavailable
  criterion tests.
- 2026-09-28 — **A stored run's `durationMs` is the time actually spent typing**,
  not the timer the test was started with. Section 9 lists `durationMs` without
  saying which; the results screen shows elapsed time, a total on the progress
  page only means something as real time typed, and the timer setting is a
  per-session choice rather than a property of the record.
- 2026-09-28 — **The error map is keyed by target cluster.** `missed` and `seen`
  are counted per target cluster, so "most missed" can name the letters and vowel
  signs a learner actually struggles with. A typed cluster past the end of the
  target word is already scored as a wrong word and is not attributed to a cluster
  it does not correspond to; only committed words are counted, like every other
  number.
- 2026-09-28 — **The backup file carries the settings too.** Section 9 says
  "export/import progress", but Section 3.5's promise is that a user can move
  devices. One file that restored the history and the error map while silently
  dropping the theme, text size and input mode would not do that, so the file is
  `{ app, version, exportedAt, settings, runs, errorMap }`. Import checks the app
  marker and the schema version and refuses anything else, so an unrelated JSON
  file cannot half-overwrite the user's data.
- 2026-09-28 — **Reset is a two-step button, not a browser `confirm()`.** Section 9
  asks for a confirmation; an in-page second step keeps the keyboard flow intact,
  is announced through `role="status"`, and needs no DOM stubbing in tests.
- 2026-09-28 — **The speed chart is a hand-rolled SVG polyline.** Section 10 allows
  hand-rolled SVG or one tiny library; a polyline plus circles is a few hundred
  bytes and keeps the progress page inside the Section 12 budget. The same numbers
  are also in the run table, so the chart is never the only way to read the data.

## Phase 4 — content and lessons

- 2026-09-28 — **A lesson drill is a content item shaped exactly like a practice
  text.** Section 8 fixes the shape of a text (`id`, `text`, `difficulty`, `topic`,
  `source`, `reviewed`) and Section 10 wants unreviewed content to fail the build.
  Giving the drills the same shape means one validator and one review flag cover
  both kinds of content, and a drill gets the same comparison rules as a practice
  text. The drills live in `content/lessons/drills.json`, and `src/content/drills.ts`
  resolves an id across both sets so a lesson can use a drill or a practice text.
- 2026-09-28 — **The drills are letter and sign drills first, words second, and the
  last two lessons reuse the existing library.** Section 8's early lessons are about
  the letters themselves, so those drills are alphabet drills (ক খ গ ঘ ঙ, কা কি কু)
  rather than invented vocabulary. Lessons 11 and 12 point at the practice texts
  that already exist instead of duplicating sentences into a second file. Every
  drill is `reviewed: false` and listed in `docs/VERIFY.md`; nothing here is
  silently guessed.
- 2026-09-28 — **A lesson is untimed and does not use `stopOnError`.** Section 7.4.5
  offers "stop on error" for beginner lessons, but that option refuses to commit a
  wrong word, which would make every committed word correct and the Section 8 pass
  criterion (90% accuracy) meaningless. Lessons therefore run the normal scoring path
  with no timer: the drill ends when the text is finished.
- 2026-09-28 — **Lesson progress is stored under `tk:v1:lessons` as Section 9
  describes it** (`bestAccuracy`, `bestWpm`, `completedAt`), written after every
  finished lesson run, and it is part of the backup file. The backup schema version
  stays at **1**: a file exported before lessons existed simply has no `lessons` key,
  which reads as empty, and bumping the version would have invalidated an export the
  user made minutes earlier for no benefit.- 2026-09-28 — **A pasted custom text is validated strictly, never repaired.**
  Section 5.2.5 asks for "Bangla text only, length limits". The checks are NFC
  normalization, whitespace collapsed to single spaces (newlines flattened, since
  the typing area does its own layout), a Bengali-block-only rule, and the limits
  12-1200 characters in 3-200 words. Anything else is reported and the run cannot
  start. The alternative - quietly converting ASCII digits to Bengali ones, or
  stripping emoji - would score a run against text the user never pasted, and the
  numbers on the results screen would be measuring something else. Latin letters
  get their own message because pasting English by mistake is the common case.
- 2026-09-28 — **Custom text lives in `tk:v1:custom` and rides in the backup file,
  without a version bump.** It is user data, not a setting: it never leaves the
  device, but losing it on an export/import round trip would be a surprise, so
  `createBackup` carries it and `applyBackup` writes it. The backup version stays
  **1** for the same reason lessons did: a file exported before the field existed
  simply has none, which reads as no custom text. Import replaces rather than
  merges, so such a file clears any stored custom text - the progress page says
  import replaces the data in this browser. `docs/VERIFY.md` item 25 asks the owner
  to confirm that is what they want.
- 2026-09-28 — **A custom run is untimed and takes over the pool.** A pasted
  passage is a fixed target, so the duration buttons are hidden and the run ends
  with the last word; a timer would only cut the user off mid-passage. While such a
  run is on screen the toolbar shows a "practising your own text" chip and a way
  back to the built-in library, and the progress page records the run with the text
  id `custom`.
- 2026-09-28 — **`PracticeText.source` gained a `"custom"` value.** The alternative
  was to call a paste "original", which is a claim about provenance the app cannot
  make. The build-time content validator still accepts only `"original"`, so no
  custom text can ever be counted as reviewed library content, and the review  flag on a custom text is set because the flag asks whether a native speaker checked
  text *this project* wrote, which is not a question about the user's paste.
- 2026-09-28 — **Minimal, typography-first home page.** The owner asked for a
  better UI with less text and approved a minimalist direction. The home page was
  rebuilt around the practice island: a centred hero (wordmark, three-word h1,
  one-sentence lead), the typing test immediately below it, and the old feature
  grid, how-it-works cards, input-mode cards and closing card replaced by
  borderless text sections — five feature one-liners, three numbered steps, four
  short FAQ rows, one CTA block. The `homeCopy` interface lost `eyebrow`,
  `secondaryCta`, `keyboardNote`, `toolsTitle`, `toolsLead`, `modesTitle`,
  `modesLead`, `modes`, `featuresLead` and `closingBody`, and gained `tagline`,
  `footnote` and `closingCta`. The input-mode distinction lives in the practice
  toolbar's mode chip, so a dedicated home section was redundant. Colours, radii
  and motion still come from the Section 6 tokens in `src/styles/tokens.css`; the
  redesign changed layout and copy, not the palette. The header nav's "how it
  works" link became a "FAQ" link (`nav.faq` added to both locales). Drop
  shadows were removed from the practice results and custom-text panels for a
  flat look; `--shadow-soft` stays defined for the settings drawer.
- 2026-09-28 — **The home page is only the test.** After seeing the first
  minimal pass the owner asked why any explanatory sections existed at all —
  monkeytype ships nothing like them. The features, how-it-works and FAQ
  sections were deleted outright, along with the closing CTA block, the FAQ
  JSON-LD schema, the `nav.how`/`nav.faq` links and keys, and every `homeCopy`
  field except `tagline`, `h1`, `lead` and `footnote`. Lessons, progress and
  privacy remain reachable from the header and footer, so nothing user-facing
  was lost — only prose that repeated the toolbar. The formula definitions that
  used to live in the FAQ are already printed on the results screen.
- 2026-09-28 — **The home page is only the test, and settings gained real
  depth.** The owner pushed further: no tagline, no lead, no footnote — the page
  is one muted title line plus the practice island (`homeCopy` is now only
  `h1`). In the same pass the settings drawer became a tabbed dialog in the
  monkeytype mould: behavior (difficulty, stop-on-error letter/word, blind mode,
  live WPM, input mode), appearance (text size, caret style bar/underline/off,
  show-all-lines), theme, and data. `src/lib/themes.ts` adds a registry of 18
  concrete palettes (serika, paper, nord, gruvbox, terminal, …) applied by
  overriding the Section 6 CSS custom properties at runtime; a serialized
  snapshot of the chosen palette is cached under `tk:v1:theme:<id>` so the
  no-flash inline bootstrap can apply it before any module loads. `theme: "dark"
  /"light"` legacy values are no longer valid in stored settings — `parseSettings`
  repairs them to `system` — and backups carrying them re-resolve the same way.
  Difficulty filtering, stop-on-error, blind mode, the caret styles, live-WPM
  hiding and single-line mode are wired into the practice island; the current
  run is never rebuilt mid-run by a settings change, only the next text is.
- 2026-09-28 — **Footer removed; header reduced to icons; words mode, weak-key
  drills, sound and Bengali numerals added.** The owner asked for a total
  monkeytype-style chrome: `SiteFooter.astro` was deleted outright and the
  header became a logo plus icon-only buttons (lessons, progress, language,
  settings) with no border. The theme registry grew to 39 concrete palettes
  (dracula, tokyonight, catppuccin, rosepine, everforest, onedark, solarized
  pair, githubdark, monokai, synthwave, cyberpunk, radical, and Bangla-specific
  ones: `bd` and `shapla`). Settings gained a numerals choice (latin/Bengali
  digits via `src/lib/numerals.ts`, applied to every stat and result) and a
  sound choice (off/click/error/both, synthesised with WebAudio in
  `src/lib/sound.ts`, no audio assets). The toolbar gained a words-mode group
  (10/25/50/100 committed words, untimed, target truncated to the goal) and a
  weak-key drill button that builds one practice text from the stored error
  map via `src/lib/weakKeys.ts` — disabled until at least one mistake is on
  record. A drill run is exited by the same controls as a custom run.
- 2026-09-28 — **Dark palette re-tuned toward monkeytype's "serika dark".** The
  owner asked for monkeytype-inspired styling. The dark values in
  `src/styles/tokens.css` changed (light mode is untouched): background and
  surfaces became warm charcoal (`#2c2e31` / `#323437`), foreground text warm
  off-white (`#d1d0c9`), the accent warm amber (`#e2b714`), and the dark
  `--correct` value became the foreground colour itself so typed text simply
  steps out of the dim untyped field instead of glowing green. Error red moved to
  monkeytype's `#ca4754`. The typing area lost its card border — the words are
  the UI — the caret became a vertical bar on the next cluster, the practice
  toolbar is centred, and untyped text uses the same `--pending` value as
  `--muted` for the dim "to do" state. This is a deliberate deviation from the
  literal Section 6 dark hex values; the token names, `light-dark()` structure
  and light palette are unchanged.
- 2026-09-29 — **The practice test is an endless word stream, like monkeytype's
  default.** A fixed passage ends, which makes speed testing about the passage
  rather than the typist. The default run now generates its target: an untimed run
  on the built-in library starts with twelve words drawn from every curated text
  and drill at the chosen difficulty, and the island appends twelve more whenever
  the caret gets within twelve words of the end, so the words never run out. Tab
  finishes the run and shows the results for everything typed.
  - **Infinity is explicit, not inferred.** `SessionState` gained an `infinite`
    flag (default false) alongside the new `extend` and `end` events. An early
    draft inferred infinity from "no timer and no word goal", which silently broke
    custom pastes, lesson drills and weak-key drills — all of them fixed targets
    that must still finish at their last word (`src/lib/customText.test.ts` caught
    it). Only `infinite: true` keeps a run going past its last target word.
  - **The word bank is deterministic and never repeats back to back.**
    `src/engine/wordbank.ts` weights each word by how often it occurs in the
    curated corpus, draws with `mulberry32` from a seed, skips words in the recent
    window where it can (the island passes the last eight target words; the bank
    caps the set at forty), and refuses a word that would repeat the one
    immediately before it. Extensions chain a monotone seed
    (`seed * 1664525 + 1013904223 mod 2^31-1`) so a long run never redraws a line,
    and starvation falls back to cycling rather than stalling.
  - **The rendered window is bounded.** An endless target must not grow the DOM,
    so only `activeIndex - 12 … activeIndex + 24` words render (1 and 12 when
    "show all lines" is off). Committed words outside the window are still scored
    — the session keeps the whole target — they are just not painted.
- 2026-09-29 — **Deeper settings, a command palette, funbox modes, a theme for
  every country flag, and a deeper progress page — one pass.** All of it is
  beyond `MASTERPLAN.md`, which is why it is recorded here; the phase checklist is
  untouched.
  - **Twelve new settings, each one wired to something that actually happens.**
    `quickRestart` (off/esc/tab/enter — **`esc` stays the default**, so the
    documented shortcut and the earlier accessibility reasoning are unchanged),
    `confidenceMode` (on = backspace stops at the word being typed, max = no
    backspace at all), `indicateTypos` (off/below/replace), `hideExtraLetters`,
    `minWpm` and `minAccuracy` (`0` = off; a run that drops below either ends
    early and says why, with a four-second and twenty-cluster grace period so a
    fresh run cannot fail on its own first word), `wordHistory` (off/results/
    always — **off by default**, so the results screen people already know does
    not change under them), `focusMode`, `capsLockWarning` (**on by default**: a
    locked keyboard changes what the phonetic engine produces), `soundVolume`,
    `funbox`, and `themeFavourites` (in the settings, so favourites ride along in
    the backup file). Settings that monster keyboards have but this app cannot do
    honestly — a layout-specific opposite-shift mode, free-target zen typing —
    were left out rather than faked.
  - **A bug from the previous batch, found and fixed**: the typing island binds
    its key handler once, and the handler read `sound` from the first render's
    closure, so the sound feature never played anything. Every value the handler
    needs now goes through a `prefsRef` that is refreshed on each render.
  - **The command bar is one island with two faces**: `Ctrl+K` opens the palette,
    `Ctrl+/` the command line, both over the same `parseCommand` grammar (unit
    tested at the grammar level, so `theme dracula`, `time 60`, `conf max` and
    `goto progress` all go through one code path). Run-level commands (`time`,
    `words`, `restart`, `next`, `end`, `weak`, `custom`) are broadcast as a window
    event and handled by the island that owns them; settings commands are written
    through `updateSettings`, so the settings module keeps a single writer and the
    practice island picks them up on the existing settings event.
  - **Overlays are tracked by name.** Both the settings drawer and the command bar
    set the attribute that pauses typing; with a boolean, closing either one would
    have cleared it while the other was still open.
  - **Funbox modes are transforms of the curated stream**, never new content:
    `numbers` (Bengali digits woven in), `punctuation` (danda, commas, quotes),
    `backwards` (cluster order reversed, so a conjunct stays one unit) and
    `memory` (only the word being typed and the next one stay visible). Invented
    text would need a native speaker before it could ship, and a transform needs
    nobody.
  - **A theme for every country flag, derived rather than hand-written.**
    `src/lib/flags.ts` holds 196 countries with two to five dominant flag colours
    each, and `flagTheme` computes the palette from them, every colour pushed
    until it clears a WCAG contrast floor (4.5:1 for text, 3.2:1 for muted,
    accent and wrong). The unit test re-checks all 196 palettes against those
    floors, so no flag can ship an unreadable theme. The derivation itself was
    rebuilt the same day — see the last entry in this file. **The colour lists are
    this project's reading of each flag's dominant colours, not an official
    specification** — they exist to make a recognisable theme, not to document
    flags. The theme registry therefore went from 40 hand-written palettes to
    ~250 themes, and the picker gained category chips (all/dark/light/flags/
    favourites), search over ids and names, a star per row, and a JSON export;
    the theme tab renders every theme at once, which is a few hundred small
    nodes in a modal and was measured as acceptable rather than assumed.
  - **Progress depth**: a run now records which test produced it (`time 60`,
    `words 25`, `∞`, `lesson`, `custom`, with the funbox mode appended when one is
    on), which is what makes personal bests per test type possible. The field is
    optional, so history recorded before it existed still loads and no backup
    version bump was needed. The page also gained streaks, 21 badges and a
    miss-rate heat grid — the grid sorts by rate rather than by raw count, because
    a cluster missed twice out of twice is a stronger signal than one missed three
    times out of a hundred.
  - **`--on-accent` became part of a theme.** Button labels are drawn on top of
    the accent, and a flag's accent can land anywhere on the lightness scale, so
    `ThemeDef` gained an optional `onAccent` (default: the token pair, white on a
    light theme and `#2c2e31` on a dark one). The flag palettes set it, and the
    variable is published and cleared with the rest of the palette.

- 2026-09-29 — **Verification pass on the deep-settings batch, with fixes.**
  - **`time` counts seconds, not minutes.** The command grammar originally
    multiplied a bare `time 60` by 60,000, so the documented example started a
    one-hour test — every other typing trainer counts seconds, and the palette's
    own rows said minutes while the settings row next to it says 1m/3m. Bare
    numbers are now seconds (`time 60` = one minute, `time 90` = 90 s), an
    explicit suffix overrides (`time 5m`, `time 45s`), the cap is 3,600 s, and
    the palette offers 15/30/60/120 s. `testTypeFor`/`parseTestType` store
    seconds, so the personal-bests buckets now coincide with the duration
    buttons: a 60-second command run and a 1m button run land in the same
    `time 60` group. A run shorter than a minute reads as `90s`, never as `1.5m`.
    Old records that stored minutes under `time N` now parse as seconds — with
    no deployed users yet, re-reading those few labels is cheaper than a parser
    that has to guess the unit forever.
  - **A run is pinned to the funbox it started with.** The stored mode used to be
    read live everywhere: the first run of a session rendered with `none` (the
    state default) before settings loaded, a mid-run change mixed two modes into
    one stream (some words reversed, some not), and the run recorded whichever
    mode was live at the end. `RunModel` now carries `funbox`, the stream
    extensions inherit it, the results label uses it, and the settings change
    waits for the next run — which is also what the hint text now says.
  - **The badge catalogue is actually 21.** The docs said 21 badges but the code
    built 20. The missing milestone is `endless10` — ten endless runs, read from
    the recorded test type via `parseTestType`, so runs that used a funbox still
    count. A test now pins the catalogue length so the count cannot drift again.

- 2026-09-29 — **The flag palettes were rebuilt so that the flag *is* the
  palette.** The owner rejected the first set of flag themes, Argentina first: the
  flag is blue, white and gold, and the theme was none of them. Two defects were
  behind that, and both are fixed.
  - **The table was short of colours.** Six flags were missing a colour that is
    part of what the flag looks like — Azerbaijan's white crescent and star,
    Comoros's green triangle, Cyprus's olive branches, Dominica's red circle —
    Kazakhstan carried a third colour that is not on the flag at all, and
    Micronesia listed its field twice. Two fields also contradicted this file's
    own "most cloth" convention and are now the widest band: Libya's black and
    Uruguay's white. Every row was re-checked against independently published
    per-country flag colour tables; the remaining differences are readings of the
    same flag, not gaps.
  - **The derivation threw the flag away.** It darkened the field by mixing it
    with black, which drains chroma — Argentina's celeste (`#74acdf`) became
    slate — and it never allowed gold to survive, because a pale colour could not
    clear the contrast floor on any page it produced. The palette is now read off
    the flag: the **page** is the field itself, deepened in HSL so its hue and its
    chroma both survive (`withLightness`, new in `colors.ts`), or paled toward
    white when the field is already light; the **accent** is the flag's most vivid
    colour that is neither the page nor the ink (Argentina's sun, Vietnam's star,
    Korea's blue); the **text** is the flag's own white on a dark page and its
    darkest ink on a light one; the **panel** leans 30% toward the field so the
    flag's second colour shows up in the interface; the **error mark** is the
    flag's own red, unless that red is already the accent — the caret and the
    error mark must not be the same pixels. Ties between equally vivid colours are
    broken by hue distance from the field, which is why Germany takes gold over
    red.
  - A flag with a white or gold field makes a light theme (21 of 196); the rest
    are dark pages in their own colour. The unit test now asserts the palette is
    still the flag — every page within 15° of its field's hue, every accent within
    12° of one of the flag's colours — and pins Argentina, Ukraine, Libya and Japan
    by name. The contrast floors are unchanged, and `accent === wrong` is asserted
    away, so no theme can mark a mistake with its own caret colour.
- 2026-09-29 — **A difficulty or funbox change restarts the run on screen.** The
  old behaviour was the reported bug: difficulty only reached "Next text", so
  switching it looked like nothing happened, and a stored funbox never loaded
  after a reload at all. A settings change that shapes the word stream must be
  visible immediately, the way monkeytype restarts when the test type changes;
  a custom paste, a lesson drill and a weak-key drill are still left alone,
  because those are fixed targets by definition.
- 2026-09-29 — **The test setup lives on the homepage, not only in the drawer.**
  The toolbar above the typing area now carries monkeytype's config bar:
  punctuation and numbers toggles (funbox modes), a time / words / zen / custom
  mode row, and duration chips — seconds in time mode, word counts in words
  mode, replacing the old minute labels (the command grammar already counts
  bare `time` numbers in seconds). The drawer keeps every option; the bar is
  the quick path.
- 2026-09-29 — **The theme picker has a homepage shortcut.** A small palette
  icon in the header opens the settings drawer straight onto its theme tab,
  over one window event (`tk:open-theme-picker`) emitted by an inline script,
  because sibling islands cannot pass props. The drawer itself is unchanged.
- 2026-09-29 — **Every mode switch builds its run from one helper.** The mode
  handlers used to carry stale state across switches: a words goal survived
  into a custom run (recording the paste as `words 25` on the progress page),
  "Next" in words mode rebuilt an unbounded stream because the render's
  `infinite` flag ignored the goal, and "New text" after a custom run dealt
  the same paste again. `startBuiltinRun` now owns pool, goal and funbox, and
  a custom run or a weak drill clears the leftover goal itself.
- 2026-09-29 — **The config bar stays visible during a custom run.** The mode
  chips are the only direct way out of a paste, so hiding the bar while one
  was on screen trapped the user in `custom` mode. The twist toggles and the
  duration chips are disabled or hidden there instead — they only shape a
  generated stream, which a paste is not.
- 2026-10-02 — **`stopOnError: "letter"` now refuses the wrong character
  itself.** The two modes used to collapse into one boolean: letter and word
  both set the session's word-level refusal, so "letter" behaved exactly like
  "word" and the drawer's promise ("letter mode refuses a wrong character")
  was never kept. The session now carries a separate `stopOnLetter` flag,
  checked on `input` events cluster by cluster (overshooting the word counts
  as wrong too). The built-in phonetic engine is exempt on purpose: its
  intermediate transliterations legitimately pass through shapes that are not
  prefixes of the target, and gating `compose` would stall the conversion.
- 2026-10-02 — **The stream extends in batches of three lines, not one.**
  `extendStream` used to add 12 words each time the surplus dropped to 36; at
  100+ WPM that meant a rebuild every ~7 seconds for no visual gain, because
  a batch lands beyond the 36-word render window either way. The extension
  size is now `STREAM_EXTENSION = 3 * STREAM_BUFFER` (36), which keeps the
  caret over twenty seconds of main-thread blockage away from the end of the
  target and cuts the number of stream rebuilds to roughly one per batch.
- 2026-10-02 — **Offline support is a hand-written service worker,
  production-only.** The site is static, so `public/sw.js` caches it with
  network-first navigations and stale-while-revalidate assets — no PWA plugin,
  no build-time precache manifest to keep in sync. The worker registers only
  when `import.meta.env.PROD`: the dev server transforms modules on the fly,
  and caching those would serve stale code after every edit, so the preview
  stays honest while the deployed site installs and works offline.
- 2026-10-02 — **The bar caret glides instead of teleporting.** A border on
  the next cluster moved in steps of one letter and never crossed a word gap
  smoothly. Now one absolutely positioned bar (`.tk-caret`, behind the
  letters, gently blinking) is measured against the anchor cluster after
  every render and slides there in 90 ms; a fresh run snaps instead of
  sliding in from the previous run's last position, and
  `prefers-reduced-motion` gets a caret that jumps and holds still. The
  underline caret stays a border on the letter it marks.
- 2026-10-02 — **The old footer comes back as one studio line.** The footer
  was deleted outright on 2026-09-28; the owner has since moved the project
  under Afterclass Studio and asked for the attribution back. It is one
  quiet, unlinked `© 2026 Afterclass Studio` line carrying
  `data-tk-chrome`, so focus mode fades it with everything else.
- 2026-10-02 — **The social card is generated geometry, not a screenshot.**
  The sandbox has no Bengali fonts (and no browser), so `public/og.png` is
  built by `scripts/generate-og.cjs` from pure shapes — word blocks, the
  gliding caret, the matra rule — on the serika-dark palette. sharp is
  deliberately not a dependency: the card is committed and the script only
  runs when the design changes.
- 2026-10-02 — **SEO lives in one layout and one contract test.** The
  WebApplication JSON-LD, og/twitter cards, robots meta and the studio
  attribution all come from `BaseLayout.astro` (every page inherits them;
  per-page titles/descriptions/canonicals/hreflang were already there), the
  404 pages exist for both locales, and `src/lib/seo.test.ts` pins the facts
  crawlers must always find.
- 2026-10-02 — **The canonical site is `https://typekori.vercel.app`.** The
  owner's Vercel deployment is where the site actually lives, so `site` in
  `astro.config.mjs` (which feeds every canonical URL, hreflang pair, the
  og:image and the sitemap) and the sitemap line in `public/robots.txt` both
  point there; the old `type-kori.pages.dev` URL is gone. The SEO contract
  test keeps robots.txt and the config from drifting apart.
- 2026-10-11 — **The guide, FAQ and About pages are content modules, not
  hand-written HTML.** `/guides` indexes them, `/guide/<slug>` renders one, and
  `/faq` and `/about` follow the same pattern, in both locales. The FAQ rows live
  in `src/content/faq.ts` and feed *both* the visible page and the `FAQPage`
  JSON-LD, so a question can never be answered one way on screen and another way
  to a crawler. `src/content/guides.test.ts` checks the structural rules that
  prose tends to break: unique slugs, a title, a summary, real headings, and
  reciprocal links between languages.
- 2026-10-11 — **The share card is drawn in the browser and uploaded nowhere.**
  A finished run can be turned into a 1200x630 PNG by `src/lib/shareCard.ts`,
  which paints a canvas locally and hands the user a file (or the OS share
  sheet). There is no image service and no network call — the project's whole
  promise is that nothing leaves the device, and a "share" button is exactly
  where that promise is easiest to break. The drawing takes a structural
  context interface, so the layout and every string on the card are unit tested
  without a real canvas.
- 2026-10-11 — **A test can live entirely in the URL.** `src/lib/presets.ts`
  encodes time, words, funbox, difficulty, layout and a custom text into the
  query string, which is what lets a teacher hand out one link that opens the
  exercise they set. Decoding is per-field defensive: a bad or hand-edited value
  is dropped and the rest of the link still opens a usable test, rather than
  taking the page down. This is also the mechanism behind the daily challenge —
  the same encoder, seeded from the date.
- 2026-10-11 — **Accessibility is a build gate, not an aspiration.**
  `scripts/axe-check.mjs` runs axe-core (jsdom) over every page in `dist/` and
  fails on a violation; CI runs it as `bun run test:a11y` *after* the build,
  because it checks the shipped HTML rather than the source. The script is a
  `.mjs` run with `node` so it stays usable outside Bun, and
  `axe-check.test.mjs` covers its own filtering so the gate cannot be widened
  by accident.
- 2026-10-11 — **The phonetic cheat sheet is generated from the grammar.**
  `/keyboard`'s tables come from `phonetic-rules.json` through
  `src/lib/phoneticGuide.ts`, not from prose. The tool and its documentation
  must never disagree about what `kkh` types, and one source is the only way to
  guarantee that: a corrected rule appears in the guide with nobody remembering
  to edit a page. Rows keep the grammar's own order (vowels অ→ঔ, then the
  traditional places of articulation) because that is the pedagogical order, and
  `phoneticGuide.test.ts` pins the group layout and the ordering rule.
- 2026-10-11 — **A run's consistency is derived, never stored.** The detail view
  recomputes it from the run's per-second speed samples. Storing it would give
  two places to disagree, and runs recorded before sampling existed have no
  samples at all: they report "not measured" rather than a 0 that would read as
  a measurement. The run's "repeat this test" link is built through the same
  preset encoder the share button uses; a test type with no preset worth
  encoding (a lesson, a paste, an endless run, a drill) gets no link instead of
  one that opens something else.
- 2026-10-11 — **Your own text is a named library, and digits are repaired
  rather than rejected.** A single stored paste meant a new exam question
  overwrote the last one, so pastes are a small named list now (the pre-library
  key is migrated on read, not dropped). Digits are accepted in either numeral
  system and can be converted to the other on request: an exam question carries
  its date and marks (`২৫ নম্বর`), so rejecting a paste over an ASCII `25` was
  never the rule anyone wanted — but numerals the learner's keyboard cannot
  produce can never be typed correctly either, so the conversion is offered, not
  silent. The library is deliberately not content: no `reviewed` flag, and the
  build-time validator never sees it.
- 2026-10-11 — **The typing game reuses the practice stream's vocabulary.**
  Falling words (`/game`) draws from the same curated bank as the endless test
  (`buildVocabulary` + `drawWords`) instead of a second, thinner word list, so
  the arcade drills the words the site actually teaches. The rulebook is a pure
  module with time passed in as an argument, which is what makes its timing
  testable; a complete word scores one point per cluster, so a long word is
  worth more. One deliberate exception: in built-in phonetic mode the engine
  re-converts the whole word as keys arrive, so a half-typed word can look wrong
  for a moment — a miss is only counted when the typed buffer can lead to *no*
  word in play, and that forgiveness is documented on `setTyped`'s option.
- 2026-10-11 — **Social cards are generated per page at build time, into
  `dist/`.** One wordless `public/og.png` was the right answer while no Bengali
  font was available to the build; it is available now, because
  `@expo-google-fonts/noto-sans-bengali` ships a real TTF and `@resvg/resvg-js`
  takes font *files* directly, so a card can carry the page's own title in
  either script without trusting the build machine's installed fonts. Cards are
  written into the build output and never committed: every deploy regenerates
  them from the pages it shipped. The naming rule exists in two runtimes (the
  layout's meta tags and the Node generator), so `src/lib/ogCard.test.ts` runs
  both over the same page list and fails if they drift; `public/og.png` stays as
  the site-wide card, so a missing per-page file degrades to a real image rather
  than a broken one.
- 2026-10-11 — **The period key types the danda in built-in mode.** Verification
  found that a Roman keyboard could not produce `।` at all, while 14 of the 26
  practice texts, one lesson drill and the punctuation funbox all contain one —
  those runs were literally impossible to finish in the built-in preview, and the
  keyboard guide claimed otherwise. `phonetic-rules.json` therefore has one
  `punctuation` row (`"."` → `।`, marked `unsourced`, listed in `docs/VERIFY.md`),
  rendered as its own table on `/keyboard` like every other group. It is the
  project's usual compromise: a rule the reference guide does not document is
  still a rule the tool needs, so it ships flagged rather than silently. The
  trade-off is deliberate and recorded: an ASCII period is no longer typeable in
  built-in mode, which only affects a pasted passage mixing Bangla with an ASCII
  `.` (no shipped text contains one). The same fix needed one more piece: the
  danda lands in the same buffer as the word, and the whole-word dictionary step
  only matched a buffer with no punctuation on it, so the last word of a sentence
  — the one the funbox, the drills and 14 texts all end on — silently fell back to
  the rules and came out wrong (`kemon.` gave কেমোন। instead of কেমন।).
  `transliterate` now resolves the word and its trailing punctuation separately
  (`splitTrailingPunctuation`), which fixes the same defect for the `,` and `!`
  the funbox appends.
- 2026-10-13 — **The stream's first frame holds a whole batch, not one line.**
  A Lighthouse run showed the home page shifting 0.099 as it hydrated: the
  server-rendered island carried one line (`STREAM_BUFFER`, 12 words), and the
  top-up effect then grew the typing block to the 36 words the render window
  shows — 122px of content arriving after paint, which the browser scores as a
  layout shift against every element the growth pushes down. `STREAM_HEAD`
  (`= STREAM_EXTENSION`) makes the first frame the settled frame: the server
  renders exactly what hydration renders, so the top-up that follows is
  invisible because it lands outside the rendered window. The words themselves
  do not change — `drawWords` is a pure function of the seed, which is why the
  server and the client already agreed on the text; only the *count* disagreed.
- 2026-10-13 — **`scrollbar-gutter: stable` on the root.** With the block now
  the right height at first paint, the desktop audit still showed CLS 0.709:
  the moment the page grows past the viewport the scrollbar appears, the layout
  viewport narrows by its width, and the whole page reflows at once — a single
  shift Chrome scores against a near-full-viewport element. Reserving the gutter
  whether or not the page scrolls removes the reflow at its cause. It is the one
  genuinely viewport-shaped fix here, and it also stops the `dvh`-centred home
  page from twitching as the chrome grows. Home went 0.099 → 0.005, and the
  lesson page, which never scrolled, was unaffected.
- 2026-10-13 — **Both subsets of the Bengali face are preloaded.** The Latin
  subset (`noto-sans-bengali-latin-wght-normal.woff2`) is not decoration on a
  Bangla site: the wordmark, the key-cap legends (`Tab`, `Shift`) and every
  English label are set in it, since it is what the stack falls back to for
  Latin code points. Preloading only the Bengali subset left the first paint
  swapping fonts for all of that text — the "web font loaded" layout shift.
  The fix costs one more preload hint and 26 KB, and it fetches only what the
  page would load anyway.
- 2026-10-13 — **Light-mode `--muted` is darker than a grey-500: `#5f6673`.**
  The small Latin legends on the on-screen keyboard sit on tinted key caps —
  a 10% finger colour over white, and `--accent-soft` for the key to press —
  where `#6b7280` measured 3.97:1, below the 4.5:1 the size needs. The token
  moved two steps darker, which clears every surface those legends land on
  (≥4.75:1) without touching the hierarchy: `--muted` still reads grey against
  `--text`. Dark mode keeps the serika grey, which already passed. This is the
  theme tokens' own rule — a token has to work everywhere it is used, not just
  on the canvas it was picked against — and it is the one colour change that
  fixes the whole family of tinted surfaces rather than one label.
- 2026-10-13 — **The logo mark is decoration when the wordmark is beside it.**
  The `ট` inside the icon tile is visible text, so an `aria-label` on the SVG
  made the home link's visible text (`ট Type Kori টাইপ করি`) something its
  accessible name (`হোম — Type Kori টাইপ করি`) did not contain — axe's
  `label-content-name-mismatch`. With the wordmark the mark is now
  `aria-hidden`; standalone (the icon on its own, as the install card uses it)
  it still carries the name.
- 2026-10-15 — **The on-screen keyboard workstream is back, and the homepage no
  longer fits one viewport.** The 2026-09-28 entry above dropped Sections 3.2,
  4 (v1.1), 5.3 and 7.8 — the national (BDS 1738) and Probhat layouts with a
  rendered board, finger colours and key hints — on the owner's call that a
  rendered keyboard was unnecessary, since every user already has a system one.
  That call is reversed in the code that now ships: the board
  (`src/components/OnScreenKeyboard.tsx`, the layouts in `src/engine/layouts/`)
  is on by default (`keyboard`, `keyboardLayout`, `fingerColors` in
  `src/lib/settings.ts`) and hides itself only below `sm`, because a Bangla
  trainer that never shows the key is asking a beginner to guess it — the point
  the old call did not weigh. The `layout` field the earlier entry listed as
  unimplemented is now real, and `/keyboard` documents the layouts it draws.
  The cost is recorded rather than hidden. The homepage's rule was never "one
  viewport always": it is a full-height column that fits exactly when its own
  content fits and scrolls otherwise (`c4aa9ce`). The words-only page fitted
  900px; the board adds ~240px and the content nav 41px, so the column now
  grows past the fold and scrolls. `scripts/verify-layout.mjs` therefore
  asserts what the page exists for rather than a fixed height: the practice
  block — the words, the board and the live stats — is inside the first
  viewport so a run starts without scrolling, the page never overflows
  sideways, the studio line is reachable, and a run still finishes.
- 2026-10-15 — **The practice island hydrates on the first interaction, not on
  load.** Phase 6's open item was mobile performance: 76–89, with 480–1,170 ms
  of Total Blocking Time under Lighthouse's 4× CPU throttle. The measurement
  said the engine's own modules were the whole of it, and nothing on the page
  needs them until a key is pressed — so the cost was *when* they ran, not what
  they weigh. `src/lib/deferredHydration.ts` keeps them off the load path: the
  server-rendered words are the page, and the first key, tap or focus starts one
  dynamic import that `hydrate`s onto the markup already there, so the words do
  not move when the engine arrives. A keystroke pressed while it loads is
  buffered and replayed on its original target — one microtask apart, because a
  synchronous burst would hand a run-ending `Tab` the state the island hydrated
  with instead of the run the keys before it just started. Typing therefore
  waits for the chunk at worst and is never dropped; a failed import says so on
  the console rather than failing silently; and a link that already carries its
  run (`?daily=…`, `?mistakes=1`, a preset) hydrates immediately, because its
  target is in the query string rather than behind an interaction. Measured on
  the built site: mobile Performance 96–98 on `/`, `/lessons/vowels/` and `/en/`,
  desktop 100 in all four categories, TBT ~200 ms, and a page nobody touches
  never fetches the engine at all. `scripts/verify-layout.mjs` holds all of it —
  it records every script the page asks for, fails if the engine's module is
  fetched before an interaction, holds that module's fetch open while fifteen
  keys are typed to check that all fifteen are replayed and the run finishes,
  and asserts the practice block is inside the first viewport. The one thing
  given up on purpose: on a cold load the first keystroke is handled a
  chunk-latency later, which is exactly why the fallback is a replay rather than
  a "please wait".
- 2026-10-15 — **The phonetic grammar was rebuilt on the reference scheme's own
  key table, because it could not type the texts the app ships.** A report that
  the built-in mode was unusable turned out to be exact rather than a matter of
  taste. Spelling every word of all 55 shipped texts the way the reference
  scheme spells them, the engine got **76 of 115 words wrong**, and four Bangla
  letters (অ, ৃ, ঞ, ৎ) had no key at all — so easy-05, easy-10, hard-03 and
  hard-04 could not be finished in built-in mode by any sequence of keystrokes.
  The cause was a single row. `o` had been mapped to ও/ো, which is what made the
  masterplan's `bhalo` → ভালো work; it also meant the commonest Bangla vowel,
  the inherent vowel that is simply not written, had no keystroke. So কর came
  out কোর, সকালে came out সোকালে, and কেমন came out কেমোন — the divergence
  `docs/VERIFY.md` item 13 had recorded as a limitation to live with rather than
  a defect. The reference scheme's rule is the opposite: a lowercase `o` is the
  inherent vowel, it writes nothing after a consonant and only keeps two
  consonants apart (`kor` is কর, `sokale` is সকালে, `kemon` is কেমন), and a
  capital `O` is what produces the o-kar (`kO` is কো). Adopting it fixes কর,
  সকালে, কেমন, এখন, কথা, অনেক, হবে and করে at once, which is why the six curated
  dictionary entries that existed only to paper over the old rule are gone and
  the list is down to two real exceptions. Eleven vowels and forty consonants
  moved onto the reference's published keys and `S`, `Sh`, `NG`, `I`, `U`, `OI`,
  `OU`, `rri` and `ৎ` were added. The whole shipped corpus now round-trips: 0 of
  115 words wrong. The `bhalo` entry survives deliberately — the masterplan's
  section 7.6 starter cases ask for `bhalo` → ভালো while the reference spelling
  is `bhalO`, and a dictionary is the mechanism for exactly that disagreement,
  so both spellings reach ভালো. The rows follow the reference implementations'
  published behaviour (their documented key table and their own test vectors)
  as a specification; no code was taken from them, and the licence analysis at
  the top of this file is unchanged. `src/engine/input/phonetic.test.ts` gained
  the guard that was missing: it spells every word of every shipped text and
  drill from the reference key table and fails if the engine gives anything back
  but that word. `docs/VERIFY.md` item 13 is answered; item 11 still stands, and
  the rows stay `nativeReviewed: false` until a native speaker checks them
  against a real keyboard — which is now more worth doing, not less.
- 2026-10-15 — **A real word list ships after all, and the rules stay the mode.**
  The entry above that put a dictionary out of scope is reversed deliberately, at
  the owner's request, because the gap it described is real: a rule table can
  spell Bangla but cannot know which spellings are words, and the reference
  implementation's own documentation puts its dictionary at ~150,000 words with
  auto-correct. What ships is not that file and not anyone's: `content/dictionary/
  bn_BD.dic` is the LibreOffice Bengali spell-check dictionary, vendored verbatim
  at a pinned revision (`e7b6108`, sha256 recorded in its notice) with its licence
  beside it, and `scripts/build-dictionary.ts` derives the index the engine reads
  (`public/dictionary/bn.txt`: 11,221 spellings, 370 KiB raw, ~100 KiB gzip,
  fetched on demand the first time built-in mode is used and cached by the service
  worker). Three decisions carry the rest:
  - **Corrections only.** An entry ships only when the rules alone produce a
    non-word from its spelling. Where the rules already produce a real word, the
    list's other word is a *preference*, and a word list is not a frequency table,
    so those 78,000 spellings are dropped — the whole index would be 2.8 MiB. It
    also means the list can only ever fix a spelling, never break one that
    already worked.
  - **The app's own targets count as words, whatever the source list thinks.**
    Verification found the failure this prevents: ক্র appears in a shipped text,
    the source list has never heard of it, and the relaxed o-kar entry for ক্রো
    answered `kro` instead — a lesson target no sequence of keystrokes could then
    produce. So the content's words are folded into the "the rules already spell a
    real word here" test at build time (they are counted, not overridden), and the
    shipped index is held to it by test. It is a build-time guarantee, so it
    covers the shipped texts and drills, not a passage the learner pastes
    themselves: such a text is checked in the app for script and length, never for
    typeability, and a word it contains that the source list does not know can in
    principle still be answered with another word. That is the same class of gap
    as a spelling the rules get wrong, and it is listed in `docs/VERIFY.md`.
  - **The engine gets a view, not a snapshot.** Conversion is synchronous and the
    list arrives after the first keystroke is possible, so `dictionarySource.ts`
    hands the engine one object that reads whatever has arrived by the time a word
    is finished; until then it behaves exactly like no list at all. A failed
    fetch, an offline first visit or a build without the asset costs corrections
    and nothing else. The fetch is same-origin, so the promise that nothing is
    fetched from a third party at run time still holds.
  The licence is the price of using someone else's data, and it is recorded in
  full: `bn_BD.dic` is GPL-2.0-only (Copyright 2018 Jacob Thomas, Bengal Creative
  Media LTD), the app's own code and grammar stay MIT, and
  `content/dictionary/NOTICE.md` states exactly what the derived index inherits
  and how to delete the whole thing — the engine falls back to its rules, which is
  the behaviour that shipped before this. `public/dictionary/bn.txt` is committed
  rather than generated into `dist/` because the dev server has to serve it and
  hosting must not need a build step of its own; `bun run build` regenerates it
  first, and  `bun run check:dictionary` (a CI step) fails when it has drifted from
  the grammar that produced it.
- 2026-10-15 — **The built-in mode's key hint walks a spelling instead of reading
  the engine's output, and the way in is one click from where it is needed.** The
  owner's report was that the on-screen keyboard suggestion had to work
  perfectly, and the honest reading of it was that the hint was guessing. In
  built-in mode the tempting hint is "which letters keep the rendered word
  compatible with the target", which is not how a composing engine works: a
  half-typed word renders as a *different* word, not as a prefix of the finished
  one. `kem` renders কেমো on the way to কেমন, `ng` is two keys for the one
  character ং, `S` produces শ where `s` produces স, and a word can be finished by
  a rule that rewrites a vowel the learner has not typed yet. Measured over the
  words the app teaches, that approach gave a wrong or missing suggestion for
  **134 of 249 words** — barely better than not showing a board.
  The fix is to stop predicting from output. `spellingsFor` collects every Roman
  spelling *known* to produce the target word — the word list's own keys for it
  (`Da^Talo`), then the rules' inverse of it and the relaxed o-kar a learner is
  likely to write — and keeps only the spellings the engine really does produce
  that word from. `nextRomanKeys` then walks whichever of those spellings the
  learner is already on and reports the next keypress, with the shift state the
  scheme needs (ট is `T`, not `t`) and the mark keys it uses (`` ` `` for a
  hasanta, `^` for the candrabindu, `.` for the danda). A wrong turn yields no
  suggestion rather than a confident wrong one, because pointing out a wrong turn
  is the session's job. `src/engine/input/phoneticHint.test.ts` walks every word
  the app teaches to completion through the hint alone, and
  `phoneticHintAsset.test.ts` does the same against the shipped dictionary asset,
  so a rule change cannot quietly break the board.
  Three smaller things had to follow. The Roman board could not draw every key
  the hint can name, so the highlight had nowhere to land: it now carries the
  number row (the shipped texts contain Bengali numerals), Backquote,
  Semicolon, and the two Shift caps — `OnScreenKeyboard.test.ts` holds the board
  and the hint's own key table together, so a future key cannot be suggested
  without a cap to colour. Digit spellings (০–৯) were added to the dictionary so
  a numeral target is walkable at all. And the hint reads `invertWord` rather
  than `romanKeys`, because the latter filters for *dictionary-key* spellings and
  silently dropped words ending in ৎ (`…t`` `), which are perfectly typeable.
  **The way in.** With the input mode still defaulting to `system` (the entry of
  2026-09-28 stands, and nothing here reverses it), a visitor who has no Bangla
  keyboard installed types English and watches nothing convert — the app's whole
  premise failing at the first keystroke, with the remedy buried in a settings
  drawer. So the alternative is now one click from the place the failure appears:
  the mode pill above the words offers "Convert Roman for me" while the system
  keyboard is selected, and the Latin-letters notice — which used to spend itself
  telling the learner to go and install something — carries the same button.
  Both go through `updateSettings`, so the existing settings listener swaps the
  engine and restarts the run: the next keystroke is already Bangla, no reload,
  no drawer. The stored default is unchanged; what changed is that the second
  option is reachable at the moment it is wanted rather than only by someone who
  already knows it exists.
- 2026-10-15 — **The three input worlds are documented for learners, because they
  are not the same thing and the names invite exactly that mistake.** A guide
  (`avro-probhat-national-layouts`, in both locales) now answers what Avro
  phonetic, Probhat and the national keyboard are, and how they relate:
  - **Avro phonetic is a transliteration engine, not a layout.** OmicronLab's
    software converts Roman keystrokes to Bangla and reaches users as Avro
    Keyboard (Windows), ibus-avro (Linux) and Avro-style software on macOS. It is
    not a fixed keymap, so "learn the Avro layout" is the wrong way to think
    about it — and the same installer also bundles fixed layouts, which is why
    "Avro" and "Probhat" get conflated. The site's own built-in mode is our
    grammar of the conventions Avro publishes; no Avro code is copied, and the
    guide says so plainly, along with the two ways this differs from the real
    thing (our exception list is small next to Avro's own dictionary, and every
    row still awaits a native speaker).
  - **Probhat is a fixed, Unicode-based layout.** It comes from the Ekushey
    Bangla computing project, ships as an optional layout in Avro Keyboard and in
    almost every Linux distribution (`bd(probhat)` in XKB), and is learned by
    position even though the arrangement looks sound-based. Conjuncts are typed
    consonant, hasanta (`/`), consonant.
  - **BDS 1738 is a layout standard, not an encoding.** The national (Jatiyo)
    layout from the Bangladesh Computer Council's initiative became BDS
    1738:2004, and it has four levels (normal, Shift, AltGr, Shift+AltGr) — one
    more than the two-level picture most learners carry. The 2004 national layout
    and Bijoy are *not* the same mapping, yet the 2018 revision of the standard
    is widely described as Bijoy-derived, so "the national standard" needs a year
    attached to mean anything. The guide says that rather than picking a side.
  The claims come from the sources recorded in the layout files themselves (the
  BCC 2006 user guide for `national.ts`, the Probhat key tables for `probhat.ts`)
  plus the published Avro material; the copy avoids the one thing it cannot
  verify, which is a design year for Probhat that no readable source establishes.
  Both fixed layouts stay `nativeReviewed: false` and the guide tells the reader
  to compare them against a real keyboard, because that is still true.
- 2026-12-23 — **Lint and format are now a gate, with oxlint and Prettier instead
  of ESLint.** The masterplan names ESLint + Prettier, but `typescript-eslint`
  8.77 refuses to load under the project's TypeScript 7.0 (`typescript-eslint
  does not support TS 7.0`; upstream support for TS ≥ 7.1 is still open), so the
  parser the TypeScript files need cannot run here. oxlint 1.99 parses the
  language natively and gives the same correctness gate (`bun run lint`:
  correctness category as errors, `no-unused-vars` denied); Prettier 3.10 with
  `prettier-plugin-astro` checks the format (`bun run format:check`). Both run in
  CI. The first lint pass found seven real unused imports/parameters and two
  stale-closure bugs in the practice island; all are fixed. Markdown, `docs/` and
  `.github/` are left out of Prettier so the masterplan stays the exact text it
  was saved as.
- 2026-12-23 — **The dev server binds `127.0.0.1` for a local run and all
  interfaces only when `PORT` is set.** Binding `0.0.0.0` always was done for
  the hosted preview's sake; a plain `bun run dev` now stays on loopback, and the
  preview path (which injects `PORT`) keeps its old behaviour, HMR off included.
- 2026-12-23 — **`scripts/verify-layout.mjs` runs in CI** (Chromium through
  Playwright) against the built site served by `astro preview`, so the layout,
  deferred-hydration and keystroke-replay invariants are checked on every push
  instead of by hand. Playwright is a dev dependency; the browser is downloaded
  in CI only.
- 2026-12-23 — **The share card now honours the `numerals` setting.**
  `ResultCardData.numerals` was documented as "digits are rendered with this
  style" but nothing read it, so a Bengali-numeral reader still got Latin digits
  on the PNG. Headline, subtitle, chips and the mistake count all go through
  `formatNumeral` now; the filename stays Latin so files still sort.
- 2026-12-23 — **Two stale-closure fixes in the practice island.** The key
  handler is bound once; it read `sound` from the first render (so the "OS
  keyboard is on" error blip never played after a settings change) and compared
  the commit against the first render's session (wrong-word error sound). Both
  now read the live values through `prefsRef` and `modelRef`.
- 2026-12-23 — **`engine/layouts/index.ts` no longer imports a type from
  `lib/progress`.** The engine must not depend on the app layer; `keyHeat` takes
  a structural `ClusterMisses` shape that the stored `ErrorMap` fits.
- 2026-12-23 — **The results panel moved to
  `src/components/practice/PracticeResults.tsx` and the shared presentational
  helpers to `practice/shared.tsx`.** `Practice.tsx` was a 2,100-line island; the
  results markup is a pure view over values the island already computed, so it
  can live apart. Markup is copied verbatim and typecheck, build and the layout
  check cover the move.
- 2026-12-23 — **Version 0.1.0 with a `CHANGELOG.md`.** The package version was
  still `0.0.0`; the first release section records the shipped feature set.
  Creating the git tag and the GitHub release stays with the owner (nothing is
  pushed from the agent workspace). Content and phonetic sign-off, the
  Safari/macOS pass and the Search Console submission remain owner tasks and are
  recorded as open in `PROGRESS.md`.
- 2026-12-23 — **Dependabot security updates and vulnerability alerts are enabled
  on the repository** (they were off), matching Section 12 of the masterplan.
- 2026-12-23 — **The GPL-2.0-only third-party word list is removed; the whole
  repository is MIT/CC0.** At the owner's request the vendored LibreOffice
  `bn_BD.dic`, its `COPYING` and its notice are deleted from `content/dictionary/`.
  A third-party GPL file cannot be relicensed by relabelling it, so the only
  clean way to make the repository MIT-only was to delete the data. The
  2026-10-15 entry above is reversed accordingly: built-in mode still consults a
  correction index, but `scripts/build-dictionary.ts` now builds it from
  `targetWords()` — the words of the project's own practice texts and lesson
  drills — and from nothing else. With the current content that is 350 words →
  373 spellings → 25 shipped corrections in 0.5 KiB (`public/dictionary/bn.txt`);
  every other word is spelled by the rules alone, as before the list existed.
  The `--format`/`--limit` and source-path options are gone with the file format
  that needed them. The asset tests now assert the index is non-empty and smaller
  than the vocabulary instead of the old 1,000-entry/5,000-word thresholds.
  README, CHANGELOG and `docs/VERIFY.md` item 28 are updated; earlier entries in
  this file stay as the record of what was true then.
- 2026-12-23 — **Six everyday lessons and 23 drills are added at the owner's
  request.** Lessons 13–18 are `everyday-words`, `family-people`,
  `market-numbers`, `time-dates`, `study-work` and `short-paragraphs`
  (`drill-30`…`drill-52`). The path now has 18 lessons and 52 drills (plus the 26
  practice texts) — 78 unreviewed items, all still `reviewed: false` for the
  native speaker pass. The lessons index copy says eighteen, and the
  all-lessons badge becomes `lesson18` at a threshold of 18 (id and label moved
  together so "all lessons" stays true); `lessons.test.ts` checks the 18 lessons
  in order. The original twelve lessons of Section 8 are unchanged.
- 2026-12-23 — **Home free practice draws a fresh random first run on every
  visit.** The complaint was exact: the home page passed `seed={1}`, so every
  visitor got the same first 36 words, because static HTML cannot vary per visit
  and the island hydrated on the first interaction to keep the engine off the
  load path. Now `PracticeIsland` takes `live`: the home page hydrates as the
  page loads and the initial run takes its seed from `randomSeed()`, which uses
  `crypto.getRandomValues` (new runs and the difficulty/funbox rebuild use it
  too, instead of `Date.now()`). The server side of a live page renders the words
  area empty — a shared preset text never flashes — and CSS
  `.typing-text:empty` reserves three lines' height so the page does not jump
  when the words arrive. Lesson drills, the daily challenge (`seedFromKey`),
  custom pastes and share links stay deterministic, and a lesson page keeps its
  server-rendered drill and deferred hydration; the fetch-and-replay path for a
  keystroke typed while the module loads is still tested. The cost is recorded,
  not hidden: the home page now fetches the engine chunk on load again (lesson
  pages do not), which is the price of per-visit random words on a static host.
  `scripts/verify-layout.mjs` replaces the "engine not fetched before
  interaction" assertion with: the words are on screen without interaction, the
  engine loaded with the page, and two fresh visits draw different first text.
- 2026-12-23 — **The live first run is drawn after hydration, not during it.**
  The first build of the live page rendered the random words in the very first
  client render while the server HTML had the words area empty, so Preact logged
  a DOM-mismatch error for every word span on page load. `Practice` now keeps a
  `liveReady` flag: the first client render matches the server (empty area), and
  a mount effect draws the random run and sets the flag. Lesson pages still
  render their drill on both sides, so they were never affected. Checked in the
  dev server console and by a Playwright walkthrough of the home test, time
  mode, lessons, daily challenge, progress, English pages and built-in phonetic
  mode — no console errors, no failed requests.
- 2026-12-23 — **The full word list is restored, and everyday spellings are
  curated on top of it.** The owner's priority is the best Bangla typing site,
  not the licence: the earlier removal of the GPL-2.0 LibreOffice `bn_BD`
  dictionary is reversed. `content/dictionary/` is back (COPYING, NOTICE.md,
  `bn_BD.dic`), and `scripts/build-dictionary.ts` builds the index from that
  list plus `targetWords()` as before. That alone still left common phonetic
  typing wrong, because the big list keys are formal inversions (`bajar`,
  `amora`, `baRi`, `korote`), not what people type. A new original file,
  `content/common-words.json` (CC0), lists 958 everyday Roman spellings with the
  common Bangla word they mean. The build merges it ahead of the rules: every
  mapping whose output differs from the rules' own answer ships with its word
  first and wins (560 entries; 398 the rules already spell right are skipped).
  A mapping that would take a spelling of one of the app's own targets is
  skipped, and any other word whose own spelling is taken is dropped so nothing
  listed becomes untypeable. The shipped index is 11,759 spellings, 381 KiB
  raw, about 0.10 MiB gzip, still fetched only for built-in mode. Spot checks
  that used to be wrong now give the common word: `sonar` → সোনার, `amra` →
  আমরা, `bazar` → বাজার, `bari` → বাড়ি, `valobasha` → ভালোবাসা, `school` →
  স্কুল, `korte` → করতে, `korbo` → করব, `jabo` → যাব, `dhonnobad` → ধন্যবাদ,
  `shundor` → সুন্দর. The asset tests now check every curated mapping, keep the
  older invariant that every listed word can be typed (by its own inverse or a
  shipped spelling), and still check that no own target becomes impossible to
  type. The 958 spellings are unreviewed and listed for the native speaker in
  `docs/VERIFY.md` item 28; README, CHANGELOG, CONTRIBUTING and the PROGRESS
  ledger are updated to match.
- 2026-12-23 — **Depth pass: six advanced lessons, longer passages, a five-minute
  chip and a missed-word drill.** The owner asked what still kept this from
  being the best Bangla typing site. The gaps were depth of learning material
  and exam-style practice, so the work adds lessons 19–24 — punctuation and
  sentences, numbers and dates, conversation, applications and notices, and two
  job-test passage sets (`drill-53`…`drill-76`, 24 drills) — plus nine practice
  texts (35 in total, 15 easy / 11 medium / 9 hard). All new copy is original,
  `reviewed: false`, and listed in `docs/VERIFY.md` item 2: 111 unreviewed items.
  Every new word passes the existing guard that built-in mode can produce it
  from its reference spelling. `lesson18` becomes `lesson24` (id, threshold and
  labels together), the lessons copy says twenty-four, and `TIME_CHIPS` gains
  300 s so a five-minute job-test run is one click away. A finished run outside
  a lesson shows **Practice missed words** (`results.practiceMistakes`): it
  builds a short untimed drill from the missed words and plays it like the
  notebook drill. The curated common-spelling list grew from 958 to 1,149
  entries (697 now change the answer; 452 the rules already spell right), so the
  index is 11,896 spellings, 385 KiB raw, about 0.10 MiB gzip. The phone layout
  is also tightened: below 640 px the typing size is capped at 24 px with a
  1.85 line height and the home gap before the test is smaller, so the first
  lines of a run fit above the fold beside the controls; the 390 px check shows
  no sideways overflow on the home page or a lesson. Tests, README, CHANGELOG,
  CONTRIBUTING, VERIFY and PROGRESS counts are updated to match. Native-speaker
  review of the content and spellings remains the one gap the agent cannot
  close.
- 2026-12-25 — **The live stream draws from a 1,124-word everyday bank, bucketed
  by word shape.** The stream and the game used to draw only from the words of
  the 35 practice sentences: 132 distinct words in total and just 39 in the
  easy set, so a "live random" test repeated the same small handful within a
  line or two. The bank now takes the Bangla side of `content/common-words.json`
  (1,072 distinct everyday words) plus the plain-word tokens of the practice
  sentences, deduplicated: 1,124 words in all. The lesson drills stay out for
  the old reason (bare letters, fragments and digit tokens are not vocabulary),
  and so do digits and punctuation now: those are funbox twists, not words.
  Difficulty is a property of the word's shape rather than of the passage it
  came from: no conjunct and at most three clusters is easy (782 words), no
  conjunct and longer is medium (113), and a word with a conjunct is hard (229).
  The rule is `wordDifficulty` in `src/content/vocabulary.ts`, and tests pin
  both the bucket integrity and the split. Every one of the 1,124 words is
  walked through the built-in phonetic hint against the shipped word index, so a
  stream that offers a word the engine cannot spell fails the build. The bank
  gives the same words to the typing game; no new Bangla content was authored
  for it, and the common words are still the unreviewed list of VERIFY item 28.
- 2026-12-25 — **The game's three speeds draw from the three buckets.** Easy
  uses the easy words, normal the medium words and hard the whole bank, so the
  game's level names mean the same thing as the difficulty setting on the
  practice page. Before, every level drew from the same small mixed pool; with
  the bank in place that would have dropped thirteen-cluster words into an easy
  round. `gameVocabulary` in `src/lib/game.ts` is the single map.
- 2026-12-25 — **The results screen charts the run's speed, drawn by the same
  hand-rolled SVG chart the progress page uses.** `TrendChart` moved out of
  `Progress.tsx` into `src/components/SpeedChart.tsx` and is now used twice in
  the progress page and once in the results panel, so the app has one chart
  component and no chart library. The series is `speedSeries(finalSamples,
  stats.wpm)`: the run's per-second samples closed with the final average when
  the last sample does not already equal it, and empty for a run shorter than
  two seconds of samples (there is no line to draw). The samples are the running
  average the island already records, so the chart is labelled and captioned as
  the average speed at each second, not as raw per-second keystroke speed.
- 2026-12-25 — **Lesson progress moved to `src/lib/lessonProgress.ts` and the
  lesson path shows marks.** The lessons index (both locales) now tags a card
  whose pass criterion was met with **Passed · best accuracy**, taken from the
  first pass (`completedAt`), and a lesson attempted but not passed with **Best
  accuracy**; nothing renders for a lesson with no record. The page is static,
  so a small bundled module reads the learner's own storage after load and fills
  the badges — no hydration of the typing island and no new page weight beyond
  that module. To keep it small, the lesson record, its parser and
  `recordLessonResult` moved into `lessonProgress.ts`, which imports only the
  storage primitives; `progress.ts` re-exports all of it, so existing imports
  are unchanged. Each lesson page also gains a `previous / all lessons / next`
  row built from `lessonNeighbors(id)`, and the new copy (পাস, সেরা, আগের পাঠ,
  পরের পাঠ, পাঠের পথ, and the English labels) is a first draft listed in
  `docs/VERIFY.md` item 22.
- 2026-12-26 — **The live word bank is prebuilt at build time.** A mobile
  Lighthouse audit of the home page scored 93 (budget: 95 or more) with a
  270 ms total blocking time; profiling showed the practice island running
  `buildBank` over 1,124 words on the main thread before it could draw the
  first words. The classifier is unchanged and still pure in
  `src/content/vocabulary.ts`; `scripts/build-wordbank.ts` (following
  `build-dictionary.ts`) writes its output to `src/content/word-bank.json`
  (25.7 kB raw, 4.9 kB gzip: 782 easy, 113 medium, 229 hard), and
  `streamVocabulary` now only imports that JSON. `bun run build:wordbank`
  regenerates the file, `bun run check:wordbank` fails when it is stale, `bun run
  build` runs the generator before `astro build`, CI runs the check, and
  `vocabulary.test.ts` pins freshness against `classifyWords`.
- 2026-12-26 — **The flag theme palettes are built on first use, not at module
  load.** `flags.ts` derived all 196 flag palettes with `flagCountries.map(flagTheme)`
  when the module was imported, and `themes.ts` built `allThemes` on top of it.
  The practice island imports `themes.ts` through `applySettings`, so every
  home page paid for 196 palettes it never showed; the idle command bar and
  settings drawer paid again. Now `allFlagThemes()` and `allThemes()` are cached
  lazy functions, `isFlagThemeId` answers validation from the country table
  alone, `flagThemeFor` / `getTheme` derive just the one stored flag, and the
  command palette and settings drawer build the catalogue only while they are
  open (`CommandBar` returns an empty list while closed; `SiteControls` filters
  only on its open theme tab). Importing `themes.ts` in Bun fell from about
  180 ms to under 20 ms.
- 2026-12-26 — **The phone live stream is a compact window with a four-line
  floor.** A phone loaded 36 words at once, which wrap to 5–6 lines (522–576 px)
  and pushed the stats below it down from 207 px (CLS 0.071).
  `streamWindow(activeIndex, targetLength, { allLines, narrow })` in
  `src/lib/run.ts` now gives a narrow live practice stream 10 words at first and
  a 12-word window after that (2 behind, the active word third, 9 ahead); the
  next fourteen are drawn once the run starts moving, so the window stays full.
  Practice reads `matchMedia("(max-width: 640px)")` lazily and passes `narrow:
  narrow && infinite`, so lessons, custom texts and weak-key drills keep the wide
  window. CSS reserves four lines for the live area on phones (`15.5rem`; three
  lines elsewhere): the real Bangla face fits three, the wider fallback face
  during a slow font load can wrap the same words onto a fourth, and the stats
  hold still in both cases. The live page also skips the throwaway first run
  (no `infinite`/`vocabulary` on the placeholder) and does not top up the idle
  stream before the first keystroke. Mobile Lighthouse on the final build gave
  100, 100 and 96 in three runs on the same machine (TBT 80, 10 and 210 ms; CLS
  0.002, 0.002 and 0), against 84–89 for the previous head in the same noisy
  session; desktop was 100 across the board. With the feature commits on top,
  alternating runs against that perf-only build gave 95, 97 and 99 for the
  final head (TBT 260, 200 and 140 ms; CLS 0) beside 98, 86 and 98 for the
  perf-only build, so the features cost nothing measurable on the home page.
- 2026-12-26 — **Lesson results lead to the next lesson, and the index marks
  where to start.** `LessonRun` gains `next?: { href, title } | null`, filled by
  each lesson page from `lessonNeighbors` at build time and carried to the
  island in its props, so the practice island never imports the lesson content.
  The results panel shows a **Next lesson: <name> →** link (the last lesson has
  none) and an **All lessons** link, both only on lesson pages. On the lessons
  index the inline script marks the first card, in path order, whose stored
  record has no `completedAt` with a **Start here** pill; a learner with every
  lesson passed sees no pill. The cards stay static and the script only reveals
  a pill element that is already in the markup.
- 2026-12-26 — **The game keeps a local best score for each speed.**
  `src/lib/gameScores.ts` stores `Partial<Record<GameLevel, number>>` under
  `tk:v1:game`; its parser keeps only the three known speeds and finite,
  non-negative numbers. `recordGameScore` replaces a best only with a strictly
  higher positive score, so a zero or an equal score never shows **New best!**.
  The score is shown under the controls for the chosen speed and on the
  round-over card. The backup file gains a `game` field (create, parse and
  apply); files exported before it read as an empty record, and `resetAll`
  clears the key with the rest of the `tk:v1:` prefix.

