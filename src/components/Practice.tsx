import { useEffect, useMemo, useRef, useState } from "preact/hooks";

import { practiceTexts } from "../content/texts";
import {
  collectMistakes,
  renderProgress,
  type ClusterState,
  type WordStatus,
} from "../engine/compare";
import { liveWordDictionary, loadWordDictionary } from "../engine/input/dictionarySource";
import { createPhoneticEngine } from "../engine/input/phonetic";
import { nextRomanKeys } from "../engine/input/phoneticHint";
import { createSystemEngine } from "../engine/input/system";
import type { EngineAction, InputEngine, InputEngineId } from "../engine/input/types";
import { keyHeat, layoutById, nextKeyHint, peakHeat, type LayoutId } from "../engine/layouts";
import { appendSpeedSample, consistency, formatDuration } from "../engine/metrics";
import { currentTargetWord, reduce, sessionStats, type SessionEvent } from "../engine/session";
import type { Difficulty, PracticeText } from "../engine/text/provider";
import { localizePath, useTranslations, type Lang } from "../i18n";
import { loadAndApplySettings, onSettingsChange, updateSettings } from "../lib/applySettings";
import { onRunCommand, type RunCommand } from "../lib/commands";
import { PRACTICE_READY_EVENT } from "../lib/deferredHydration";
import type { FunboxMode } from "../lib/funbox";
import {
  addCustomItem,
  clearCustomLibrary,
  customPracticeText,
  customRunOptions,
  emptyLibrary,
  loadCustomLibrary,
  loadCustomText,
  removeCustomItem,
  saveCustomLibrary,
  type CustomLibrary,
  type CustomRunOptions,
} from "../lib/customText";
import {
  loadLessonProgress,
  newRunId,
  recordLessonResult,
  recordRun,
  SAMPLE_LIMIT,
  type LessonProgress,
} from "../lib/progress";
import {
  allowsBackspace,
  defaultSettings,
  type CaretStyle,
  type ConfidenceMode,
  type IndicateTypos,
  type QuickRestart,
  type Settings,
  type WordHistory,
} from "../lib/settings";
import { formatNumeral } from "../lib/numerals";
import { decodePreset, presetUrl, type Preset } from "../lib/presets";
import { loadErrorMap, loadRuns, personalBests } from "../lib/progress";
import { dayKey, isDayKey, seedFromKey } from "../lib/daily";
import { buildMistakeText, mistakeWords } from "../lib/mistakes";
import {
  buildVocabulary,
  createRun,
  extendStream,
  HISTORY_LIMIT,
  STREAM_BUFFER,
  testTypeFor,
  type RunModel,
} from "../lib/run";
import { buildAdaptiveText } from "../lib/adaptive";
import { playSound } from "../lib/sound";
import { minimumFailure } from "../lib/thresholds";
import { buildWeakKeyText, topWeakKeys } from "../lib/weakKeys";
import CustomText from "./CustomText";
import OnScreenKeyboard from "./OnScreenKeyboard";
import ShareResult from "./ShareResult";

/** Everything the runner needs for one lesson, resolved at build time. */
export interface LessonRun {
  id: string;
  title: string;
  passAccuracy: number;
  texts: PracticeText[];
}

interface Props {
  lang: Lang;
  /** Fixed seed keeps the first text identical on the server and after hydration. */
  seed?: number;
  /** Lesson mode: a fixed drill set with a pass criterion instead of a timed test. */
  lesson?: LessonRun;
}

/** Time-mode chips in **seconds**, monkeytype-style. */
const TIME_CHIPS: readonly number[] = [15, 30, 60, 120];
const WORD_GOALS: readonly number[] = [10, 25, 50, 100];
const TEST_MODES = ["time", "words", "zen", "custom"] as const;
type TestMode = (typeof TEST_MODES)[number];
/** How many typed words the results screen lists back. */
const WORD_HISTORY_ROWS = 40;

function createEngine(mode: InputEngineId): InputEngine {
  // The word list is handed over by reference rather than by value: it is fetched
  // after the engine exists, and the engine sees it as it arrives.
  return mode === "avro-phonetic"
    ? createPhoneticEngine({ dictionary: liveWordDictionary })
    : createSystemEngine();
}

function clusterClass(
  state: ClusterState,
  isNext: boolean,
  blindMode: boolean,
  caretStyle: CaretStyle,
): string {
  // The bar caret is a separate gliding element (`.tk-caret`) that the island
  // measures and slides between clusters; a border here would teleport in
  // steps of one cluster. The underline caret stays a border — it belongs to
  // the letter it marks.
  const caret = isNext && caretStyle === "underline" ? " border-b-2 border-accent" : "";

  // Blind mode: correctness is never coloured — raw speed only.
  if (blindMode) return `text-text${caret}`;

  switch (state) {
    case "correct":
      // Typed text is the page's foreground colour: nothing glows, it simply
      // steps out of the dim untyped field — the monkeytype convention.
      return `text-text${caret}`;
    case "wrong":
      return `text-wrong underline decoration-wrong decoration-2 underline-offset-4${caret}`;
    case "extra":
      return `text-wrong/80${caret}`;
    default:
      return `text-pending${caret}`;
  }
}

function wordClass(status: WordStatus): string {
  switch (status) {
    case "correct":
      return "opacity-70";
    case "active":
      return "rounded-control bg-accent-soft";
    default:
      return "";
  }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div class="flex min-w-[4.5rem] flex-col">
      <span class="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">{label}</span>
      <span class="text-lg font-semibold tabular-nums leading-tight text-text">{value}</span>
    </div>
  );
}

/** Count of usable weak keys, computed without allocating the ranked list twice. */
function topWeakKeyCount(
  errorMap: Readonly<Record<string, { missed: number; seen: number }>>,
): number {
  return topWeakKeys(errorMap).length;
}

export default function Practice({ lang, seed = 1, lesson }: Props) {
  const t = useTranslations(lang);

  const [library, setLibrary] = useState<CustomLibrary>(() => emptyLibrary());
  const [customRun, setCustomRun] = useState<PracticeText | null>(null);
  const [customPanelOpen, setCustomPanelOpen] = useState(false);
  const [customStorageOk, setCustomStorageOk] = useState(true);
  const [blindMode, setBlindMode] = useState(false);
  const [liveWpm, setLiveWpm] = useState(true);
  const [caretStyle, setCaretStyle] = useState<CaretStyle>("bar");
  const [stopOnError, setStopOnError] = useState(false);
  const [stopOnErrorWord, setStopOnErrorWord] = useState(false);
  const [storedDifficulty, setStoredDifficulty] = useState<Difficulty | "all">("all");
  const [showAllLines, setShowAllLines] = useState(true);
  const [numerals, setNumerals] = useState<"latin" | "bengali">("latin");
  const [sound, setSound] = useState<"off" | "click" | "error" | "both">("off");
  const [wordGoal, setWordGoal] = useState<number | null>(null);
  const [weakDrill, setWeakDrill] = useState<PracticeText | null>(null);
  /** The day whose challenge is on screen, or null for an ordinary run. */
  const [dailyKey, setDailyKey] = useState<string | null>(null);
  /** The best speed for this run's test type before the run started. */
  const [previousBest, setPreviousBest] = useState<number | null>(null);
  /** The finished run's per-second speed, for the consistency score. */
  const [finalSamples, setFinalSamples] = useState<number[]>([]);
  const [quickRestart, setQuickRestart] = useState<QuickRestart>("esc");
  const [confidenceMode, setConfidenceMode] = useState<ConfidenceMode>("off");
  const [indicateTypos, setIndicateTypos] = useState<IndicateTypos>("off");
  const [hideExtraLetters, setHideExtraLetters] = useState(false);
  const [minWpm, setMinWpm] = useState(0);
  const [minAccuracy, setMinAccuracy] = useState(0);
  const [wordHistory, setWordHistory] = useState<WordHistory>("off");
  const [focusMode, setFocusMode] = useState(false);
  const [capsLockWarning, setCapsLockWarning] = useState(true);
  const [soundVolume, setSoundVolume] = useState(defaultSettings.soundVolume);
  const [funbox, setFunbox] = useState<FunboxMode>("none");
  const [capsOn, setCapsOn] = useState(false);
  const [linkState, setLinkState] = useState<"idle" | "copied" | "address">("idle");
  const [keyboard, setKeyboard] = useState(defaultSettings.keyboard);
  const [keyboardLayout, setKeyboardLayout] = useState<LayoutId>(defaultSettings.keyboardLayout);
  const [fingerColors, setFingerColors] = useState(defaultSettings.fingerColors);
  /** Why a run stopped early, if the minimum speed or accuracy cut it off. */
  const [failReason, setFailReason] = useState<"wpm" | "accuracy" | null>(null);

  // A lesson drills a fixed set, untimed, and a custom run drills exactly the
  // text the user pasted. On the practice page the first text is deliberately an
  // easy one: a beginner should not meet a conjunct-heavy sentence in the first
  // five seconds.
  const pool = lesson?.texts ?? (customRun !== null ? [customRun] : practiceTexts);
  const difficulty = lesson === undefined ? storedDifficulty : "all";
  // Only a free practice run streams. A lesson, a weak-key drill and a custom
  // paste are fixed texts by definition — the user chose those exact words.
  const infinite = lesson === undefined && customRun === null && weakDrill === null;
  const vocabulary = useMemo(() => buildVocabulary(difficulty), [difficulty]);
  // The adaptive drill draws from the whole library, not the difficulty the user
  // happens to be practising: it is about the words they got wrong, wherever
  // those words came from. It is built the first time a drill asks for it rather
  // than while the page hydrates — the vocabulary is a pure function of the
  // shipped texts, so nothing is lost by waiting (`buildVocabulary` caches it).
  const fullVocabulary = () => buildVocabulary("all");
  // Funbox only twists a generated stream: a pasted text or a lesson drill is the
  // user's own target and is shown exactly as it was written.
  const activeFunbox: FunboxMode = infinite ? funbox : "none";

  const [model, setModel] = useState<RunModel>(() =>
    createRun({
      pool,
      durationMs: null,
      seed,
      difficulty: lesson === undefined ? "easy" : "all",
      infinite,
      vocabulary,
      funbox: "none",
    }),
  );
  const [now, setNow] = useState(0);
  const [mode, setInputMode] = useState<InputEngineId>(defaultSettings.inputMode);
  const [osKeyboard, setOsKeyboard] = useState(false);
  const [lessonRecord, setLessonRecord] = useState<LessonProgress | null>(null);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  // The gliding bar caret: the words container it is measured inside, the bar
  // element itself, and the run it last snapped for (a fresh run must jump to
  // its start, not slide there from the previous run's last position).
  const wordsRef = useRef<HTMLDivElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);
  const caretRunRef = useRef<string | null>(null);
  const engineRef = useRef<InputEngine>(createEngine(defaultSettings.inputMode));
  // Per-second speed for the run on screen, keyed by run identity so a restart
  // or a new text starts a fresh series instead of extending the old one.
  const samplesRef = useRef<{ key: string; values: number[] }>({ key: "", values: [] });
  // The document-level key handler is mounted once, so it reads the run through
  // this ref instead of a stale closure.
  const modelRef = useRef<RunModel | null>(null);
  modelRef.current = model;

  // The key handler is bound once, so anything it reads must come through a ref:
  // a value captured from the first render would never see a settings change.
  const prefsRef = useRef({
    sound,
    soundVolume,
    quickRestart,
    confidenceMode,
    capsLockWarning,
  });
  prefsRef.current = { sound, soundVolume, quickRestart, confidenceMode, capsLockWarning };

  // Apply the stored theme, text size and input mode as soon as the island is up.
  // The stored funbox and difficulty are loaded into state; when either differs
  // from what the first run was built with, the rebuild effect below restarts
  // the run with them, so a stored choice is on screen without a click.
  useEffect(() => {
    const stored = loadAndApplySettings();
    settingsRef.current = stored;
    setInputMode(stored.inputMode);
    engineRef.current = createEngine(stored.inputMode);
    setBlindMode(stored.blindMode);
    setLiveWpm(stored.liveWpm);
    setCaretStyle(stored.caretStyle);
    setStopOnError(stored.stopOnError !== "off");
    setStopOnErrorWord(stored.stopOnError === "word");
    setStoredDifficulty(stored.difficulty);
    setShowAllLines(stored.showAllLines);
    setNumerals(stored.numerals);
    setSound(stored.sound);
    setSoundVolume(stored.soundVolume);
    setQuickRestart(stored.quickRestart);
    setConfidenceMode(stored.confidenceMode);
    setIndicateTypos(stored.indicateTypos);
    setHideExtraLetters(stored.hideExtraLetters);
    setMinWpm(stored.minWpm);
    setMinAccuracy(stored.minAccuracy);
    setWordHistory(stored.wordHistory);
    setFocusMode(stored.focusMode);
    setCapsLockWarning(stored.capsLockWarning);
    setFunbox(stored.funbox);
    setKeyboard(stored.keyboard);
    setKeyboardLayout(stored.keyboardLayout);
    setFingerColors(stored.fingerColors);
  }, []);

  // The word list is fetched the first time built-in mode is in play, and never
  // before: it is 370 KiB that no other mode has any use for. `ready` exists so the
  // on-screen hint is recomputed once it arrives — the hint is derived from the
  // engine, so it must not be built from a dictionary the engine never had.
  const [dictionaryReady, setDictionaryReady] = useState(false);
  useEffect(() => {
    if (mode !== "avro-phonetic") return;
    let cancelled = false;
    void loadWordDictionary().then(() => {
      if (!cancelled) setDictionaryReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  // The settings drawer can change the input mode while a run is on screen.
  useEffect(
    () =>
      onSettingsChange((settings) => {
        settingsRef.current = settings;
        setInputMode((current) => {
          if (current === settings.inputMode) return current;
          engineRef.current = createEngine(settings.inputMode);
          setOsKeyboard(false);
          setModel((run) => ({
            ...run,
            session: reduce(run.session, { type: "restart", at: Date.now() }),
          }));
          return settings.inputMode;
        });
        setBlindMode(settings.blindMode);
        setLiveWpm(settings.liveWpm);
        setCaretStyle(settings.caretStyle);
        setStopOnError(settings.stopOnError !== "off");
        setStopOnErrorWord(settings.stopOnError === "word");
        setStoredDifficulty(settings.difficulty);
        setShowAllLines(settings.showAllLines);
        setNumerals(settings.numerals);
        setSound(settings.sound);
        setSoundVolume(settings.soundVolume);
        setQuickRestart(settings.quickRestart);
        setConfidenceMode(settings.confidenceMode);
        setIndicateTypos(settings.indicateTypos);
        setHideExtraLetters(settings.hideExtraLetters);
        setMinWpm(settings.minWpm);
        setMinAccuracy(settings.minAccuracy);
        setWordHistory(settings.wordHistory);
        setFocusMode(settings.focusMode);
        setCapsLockWarning(settings.capsLockWarning);
        setKeyboard(settings.keyboard);
        setKeyboardLayout(settings.keyboardLayout);
        setFingerColors(settings.fingerColors);
        setFunbox((current) => {
          if (current === settings.funbox) return current;
          // The rebuild effect below restarts the run with the new twist, so
          // the choice is visible immediately instead of on some later run.
          return settings.funbox;
        });
      }),
    [],
  );

  // The last full settings snapshot this island knows about, so a quick control
  // here can write a complete settings object without owning the whole schema.
  const settingsRef = useRef<Settings>(defaultSettings);

  // A difficulty or funbox change is visible immediately: the run on screen is
  // rebuilt from the new choice, the way monkeytype restarts when the test type
  // changes. Before this, difficulty only reached "Next text" — switching it
  // looked like nothing happened — and a stored funbox never loaded at all.
  // The first render is skipped (the deliberate easy first text survives) and a
  // custom paste, a lesson drill or a weak-key drill is left alone: those are
  // fixed targets by definition, and a funbox must never rewrite them.
  const mountedRef = useRef(false);
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!infinite) return;

    engineRef.current.reset();
    setOsKeyboard(false);
    setFailReason(null);
    setModel((current) =>
      createRun({
        pool,
        durationMs: current.durationMs,
        seed: Date.now() % 0x7fff_ffff,
        history: current.history,
        difficulty,
        stopOnError: stopOnErrorWord ? "word" : stopOnError ? "letter" : "off",
        wordGoal,
        infinite,
        vocabulary,
        funbox: activeFunbox,
      }),
    );
    // Only the difficulty and the funbox drive the rebuild; the other values are
    // read as they are in the render that scheduled this effect.
  }, [difficulty, activeFunbox]);

  const apply = (event: SessionEvent) => {
    setModel((current) => ({ ...current, session: reduce(current.session, event) }));
    if ("at" in event) setNow(event.at);
  };

  /** Feedback blips; computed from the event before the state lands. */
  const applyWithSound = (event: SessionEvent) => {
    const { sound: soundMode, soundVolume: volume } = prefsRef.current;
    if (soundMode === "click" || soundMode === "both") playSound("click", volume);

    if ((soundMode === "error" || soundMode === "both") && event.type === "commit") {
      const upcoming = reduce(model.session, event).committed.at(-1);
      if (upcoming !== undefined && upcoming.correct === false) playSound("error", volume);
    }

    apply(event);
  };

  const restart = () => {
    engineRef.current.reset();
    setOsKeyboard(false);
    setFailReason(null);
    setModel((current) => ({
      ...current,
      session: reduce(current.session, { type: "restart", at: Date.now() }),
    }));
  };

  /**
   * Build a fresh run from the built-in library. Every mode switch funnels
   * through here so no handler can inherit a stale pool: the closure of a
   * render that still had a custom paste (or a weak drill) on screen would
   * otherwise build the new run from the old target.
   */
  const startBuiltinRun = (
    options: { durationMs: number | null; wordGoal: number | null } & {
      /** Override for words mode: a goal streams so the goal is always reachable. */
      infinite?: boolean;
    },
  ) => {
    if (lesson !== undefined) return;

    const { durationMs, wordGoal: goal, infinite: infiniteOverride } = options;
    const infinite = infiniteOverride ?? goal === null;
    engineRef.current.reset();
    setOsKeyboard(false);
    setFailReason(null);
    setWeakDrill(null);
    setCustomRun(null);
    setDailyKey(null);
    setCustomPanelOpen(false);
    setWordGoal(goal);
    setModel(
      createRun({
        pool: practiceTexts,
        durationMs,
        seed: Date.now() % 0x7fff_ffff,
        history: [],
        difficulty,
        stopOnError: stopOnErrorWord ? "word" : stopOnError ? "letter" : "off",
        wordGoal: goal,
        // A bounded words run ends at its goal; timed and endless runs stream.
        infinite,
        vocabulary,
        funbox: activeFunbox,
      }),
    );
  };

  const nextText = () => {
    if (customRun !== null) {
      // "Next" while a paste is on screen returns to the built-in library.
      startBuiltinRun({ durationMs: model.durationMs, wordGoal: null });
      return;
    }
    engineRef.current.reset();
    setOsKeyboard(false);
    setWeakDrill(null);
    setDailyKey(null);
    setModel((current) =>
      createRun({
        pool,
        durationMs: current.durationMs,
        seed: Date.now() % 0x7fff_ffff,
        history: current.history,
        difficulty,
        stopOnError: stopOnErrorWord ? "word" : stopOnError ? "letter" : "off",
        wordGoal,
        // Every built-in mode streams now: timed and endless runs keep drawing
        // ahead, and a words-goal run streams too while the session ends it
        // exactly at the goal. A fixed run only happens when no vocabulary is
        // available, which createRun falls back to on its own.
        infinite: true,
        vocabulary,
        funbox: activeFunbox,
      }),
    );
  };

  const chooseDuration = (durationMs: number | null) => {
    startBuiltinRun({ durationMs, wordGoal: null });
  };

  /**
   * The config bar's active mode, derived from the run: which chip row makes
   * sense right now. `custom` wins once a paste is on screen — or while the
   * paste panel is open, since the user is headed there.
   */
  const activeMode: TestMode =
    customRun !== null || customPanelOpen
      ? "custom"
      : wordGoal !== null
        ? "words"
        : model.durationMs !== null
          ? "time"
          : "zen";

  /**
   * Switch the test mode from the config bar. `time`/`words` land on their
   * first chip so the change is visible; `zen` is the endless run; `custom`
   * opens the paste panel. A custom paste and a lesson drill keep their own
   * run until the user leaves them.
   */
  const chooseMode = (testMode: TestMode) => {
    if (testMode === "custom") {
      // The chip is a switch, not just a door: a paste this browser already
      // saved starts right away, so the words on screen become the user's own
      // the moment they click. Only with nothing saved does it open the panel
      // to ask for the text first.
      const stored = customRun ?? loadCustomText();
      if (stored !== null) {
        startCustomRun(stored.text);
        return;
      }
      setCustomPanelOpen(true);
      return;
    }
    if (testMode === activeMode) return;

    if (testMode === "time") {
      startBuiltinRun({ durationMs: TIME_CHIPS[0] * 1000, wordGoal: null });
      return;
    }
    if (testMode === "words") {
      startBuiltinRun({ durationMs: null, wordGoal: WORD_GOALS[0], infinite: true });
      return;
    }
    startBuiltinRun({ durationMs: null, wordGoal: null });
  };

  /**
   * Show or hide the on-screen keyboard. Written through `updateSettings` like
   * every other preference, so the choice survives a reload and reaches the
   * settings drawer through the same broadcast.
   */
  const toggleKeyboard = () => {
    const snapshot: Settings = { ...settingsRef.current, keyboard: !settingsRef.current.keyboard };
    settingsRef.current = snapshot;
    updateSettings(snapshot);
  };

  /**
   * Copy a link that reproduces this test.
   *
   * A daily challenge already *is* a link, so the address bar is copied as it
   * stands; any other run writes its text, goal, funbox, difficulty and layout
   * into the query string so the link opens the same exercise. Clipboard access
   * can be refused, in which case the URL is left in the address bar instead and
   * the button says so rather than claiming a copy that did not happen.
   */
  const copyTestLink = async () => {
    const preset: Preset = {
      text: customRun?.text,
      // A word goal wins over a timer, here as everywhere: the two cannot both
      // apply to one run, and the encoder writes only whichever is set.
      words: wordGoal ?? undefined,
      time:
        wordGoal === null && model.durationMs !== null
          ? Math.round(model.durationMs / 1000)
          : undefined,
      funbox: activeFunbox !== "none" ? activeFunbox : undefined,
      difficulty: difficulty !== "all" ? difficulty : undefined,
      layout: keyboardLayout,
    };

    const url = dailyKey === null ? presetUrl(window.location.href, preset) : window.location.href;

    let state: "copied" | "address" = "copied";
    try {
      if (navigator.clipboard === undefined) throw new Error("no clipboard");
      await navigator.clipboard.writeText(url);
    } catch {
      state = "address";
    }

    if (dailyKey === null) window.history.replaceState(null, "", url);
    setLinkState(state);
    window.setTimeout(() => setLinkState("idle"), 2500);
  };

  /**
   * Switch between the installed Bangla keyboard and the built-in phonetic
   * engine, from the practice screen itself.
   *
   * The two mode buttons exist because the moment a learner needs them is the
   * moment they are stuck: arriving with no Bangla keyboard installed, every
   * Roman key they press is wrong output and the settings drawer is somewhere
   * else. Writing through `updateSettings` stores the choice, applies it and
   * broadcasts it, and the listener above swaps the engine and restarts the
   * run, so one click converts the very next keystroke.
   */
  const switchInputMode = (next: InputEngineId) => {
    if (next === settingsRef.current.inputMode) return;
    const snapshot: Settings = { ...settingsRef.current, inputMode: next };
    settingsRef.current = snapshot;
    updateSettings(snapshot);
  };

  /**
   * Stream-twist toggle for the config bar. Writing through `updateSettings`
   * stores the choice, applies it and broadcasts it, and the rebuild effect
   * above restarts the run with the new twist.
   */
  const toggleFunbox = (next: FunboxMode) => {
    if (next === funbox) return;
    const snapshot: Settings = { ...settingsRef.current, funbox: next };
    settingsRef.current = snapshot;
    updateSettings(snapshot);
  };

  /**
   * Words mode: commit a fixed number of words, untimed. The run streams from
   * the vocabulary and ends exactly at the goal, so every chip from 10 to 100
   * has enough words to type no matter how short the practice sentences are.
   * A null goal is the endless stream, which never ends on its own.
   */
  const chooseWordGoal = (goal: number | null) => {
    startBuiltinRun({ durationMs: null, wordGoal: goal, infinite: goal !== null });
  };

  /** One focused drill over the clusters this browser mistypes most. */
  const startWeakDrill = () => {
    const drill = buildWeakKeyText(loadErrorMap(), [
      "কষ্ট",
      "জ্ঞান",
      "স্কুল",
      "ক্ষমা",
      "দ্বার",
      "নিশ্চয়",
      "উৎসব",
      "স্বর",
      "ঋণ",
      "যত্ন",
    ]);
    if (drill === null) return;

    engineRef.current.reset();
    setOsKeyboard(false);
    // The drill is its own fixed target: a words goal left over from the mode
    // the user was in would linger in the toolbar state and the run record.
    setWordGoal(null);
    setWeakDrill(drill);
    setDailyKey(null);
    setModel(
      createRun({
        pool: [drill],
        durationMs: null,
        seed: Date.now() % 0x7fff_ffff,
        stopOnError: stopOnErrorWord ? "word" : stopOnError ? "letter" : "off",
      }),
    );
  };

  /**
   * The daily challenge: an endless stream drawn from the day's seed, so every
   * device that opens this date sees the exact same words. Nothing is fetched —
   * the date is the whole state, which is also what makes the link shareable.
   */
  const startDaily = (key: string) => {
    engineRef.current.reset();
    setOsKeyboard(false);
    setFailReason(null);
    setCustomRun(null);
    setCustomPanelOpen(false);
    setWeakDrill(null);
    setWordGoal(null);
    setDailyKey(key);
    setModel(
      createRun({
        pool: practiceTexts,
        durationMs: null,
        seed: seedFromKey(key),
        difficulty,
        infinite: true,
        vocabulary,
        funbox,
      }),
    );
  };

  /**
   * The adaptive drill: words you missed, words carrying your weakest clusters,
   * and fresh vocabulary, woven together by `lib/adaptive`. It is the mistake
   * notebook and the weak-key drill in one session, weighted by your own data.
   */
  const startAdaptiveDrill = () => {
    const drill = buildAdaptiveText(loadErrorMap(), loadRuns(), fullVocabulary());
    if (drill === null) return;

    engineRef.current.reset();
    setOsKeyboard(false);
    setFailReason(null);
    setWordGoal(null);
    setDailyKey(null);
    setWeakDrill(drill);
    setModel(
      createRun({
        pool: [drill],
        durationMs: null,
        seed: Date.now() % 0x7fff_ffff,
        stopOnError: stopOnErrorWord ? "word" : stopOnError ? "letter" : "off",
      }),
    );
  };

  /** One drill over the words the notebook says this browser keeps missing. */
  const startMistakeDrill = () => {
    const drill = buildMistakeText(loadRuns());
    if (drill === null) return;

    engineRef.current.reset();
    setOsKeyboard(false);
    setFailReason(null);
    setWordGoal(null);
    setDailyKey(null);
    setWeakDrill(drill);
    setModel(
      createRun({
        pool: [drill],
        durationMs: null,
        seed: Date.now() % 0x7fff_ffff,
        stopOnError: stopOnErrorWord ? "word" : stopOnError ? "letter" : "off",
      }),
    );
  };

  //
  // Custom text (Section 4.8). Starting one keeps the paste in the library,
  // switches the pool to it and starts the run. A paste is a fixed target, so it
  // can be bounded by a timer or a word goal - and by default it runs to its own
  // last word, because cutting a learner off mid-passage is nobody's idea of
  // practice.
  const startCustomRun = (
    text: string,
    durationMs: number | null = null,
    goal: number | null = null,
    // The name from the paste panel. A preset link has none, so the library
    // names that one after its first words.
    name?: string,
  ) => {
    const item = customPracticeText(text);
    const added = addCustomItem(library, {
      text: item.text,
      ...(name === undefined ? {} : { name }),
      savedAt: Date.now(),
    });

    setCustomRun(item);
    if (added !== null) {
      // Keep what was just typed in the list. A refused write is reported; a
      // full library is already visible as `19/20` in the panel.
      setLibrary(added.library);
      setCustomStorageOk(saveCustomLibrary(added.library));
    }
    setCustomPanelOpen(false);
    // The run's own goal is the panel's or the link's: everything the previous
    // mode was carrying must go, or the results screen and the progress page
    // would record the paste as `words 25`.
    setWordGoal(goal);
    setDailyKey(null);
    engineRef.current.reset();
    setOsKeyboard(false);
    setModel(
      createRun({
        pool: [item],
        durationMs,
        // A word goal trims the passage to its first N words, exactly as it
        // trims a lesson drill.
        wordGoal: goal,
        seed: Date.now() % 0x7fff_ffff,
        difficulty: "all",
      }),
    );
  };

  /** The paste panel's own start: it hands over the text, its limits and its name. */
  const startPanelRun = (text: string, options: CustomRunOptions, name: string) => {
    startCustomRun(text, options.durationMs, options.wordGoal, name);
  };

  /** Save a paste without starting it. False means the library is full. */
  const saveCustomItem = (name: string, text: string): boolean => {
    const added = addCustomItem(library, { name, text, savedAt: Date.now() });
    if (added === null) return false;

    setLibrary(added.library);
    setCustomStorageOk(saveCustomLibrary(added.library));
    return true;
  };

  /** Forget one stored paste, and leave the run if it was that one on screen. */
  const deleteCustomItem = (id: string) => {
    const removed = library.items.find((item) => item.id === id);
    const next = removeCustomItem(library, id);

    setLibrary(next);
    setCustomStorageOk(saveCustomLibrary(next));
    if (removed !== undefined && customRun !== null && removed.text === customRun.text) {
      leaveCustomRun();
    }
  };

  const useBuiltinTexts = () => {
    startBuiltinRun({ durationMs: model.durationMs, wordGoal: null });
  };

  /**
   * Leave a custom run for the built-in texts, keeping the paste panel open if it
   * was: a learner tidying the library must not be thrown out of it by deleting
   * the passage that happened to be on screen.
   */
  const leaveCustomRun = () => {
    const panelWasOpen = customPanelOpen;
    startBuiltinRun({ durationMs: model.durationMs, wordGoal: null });
    if (panelWasOpen) setCustomPanelOpen(true);
  };

  // The test type recorded with a run, so personal bests can be grouped the way
  // monkeytype groups them: `time 60`, `words 25`, `∞`, `lesson`, `custom`.
  const testTypeOf = (run: RunModel): string =>
    testTypeFor({
      durationMs: run.durationMs,
      wordGoal,
      kind:
        lesson !== undefined
          ? "lesson"
          : weakDrill !== null
            ? weakDrill.id === "adaptive"
              ? "adaptive"
              : "weak"
            : customRun !== null
              ? "custom"
              : dailyKey !== null
                ? "daily"
                : undefined,
      funbox: run.funbox,
    });

  /**
   * Commands from the command bar. Settings-level commands are written through
   * `updateSettings` and arrive on the settings event; only the run-level ones
   * land here. The handler is kept in a ref so it always sees the current state
   * even though the subscription is mounted once.
   */
  const commandRef = useRef<(command: RunCommand) => void>(() => undefined);
  commandRef.current = (command) => {
    switch (command.name) {
      case "time":
        chooseDuration(command.durationMs);
        break;
      case "words":
        chooseWordGoal(command.goal);
        break;
      case "restart":
        restart();
        break;
      case "next":
        nextText();
        break;
      case "end":
        apply({ type: "end", at: Date.now() });
        break;
      case "weak":
        startWeakDrill();
        break;
      case "custom":
        setCustomPanelOpen(true);
        break;
    }
  };

  useEffect(() => onRunCommand((command) => commandRef.current(command)), []);

  /** Forget every stored paste, and stop practising one if it was on screen. */
  const dropAllCustomText = () => {
    clearCustomLibrary();
    setLibrary(emptyLibrary());
    setCustomStorageOk(true);
    if (customRun !== null) leaveCustomRun();
  };

  // The best result for this lesson so far, read once on mount.
  useEffect(() => {
    if (lesson === undefined) return;
    setLessonRecord(loadLessonProgress()[lesson.id] ?? null);
  }, [lesson]);

  // The pastes this browser kept earlier, if any. Read after mount, never during
  // it, so the first paint matches what the server rendered.
  useEffect(() => {
    setLibrary(loadCustomLibrary());
  }, []);

  //
  // A preset link: text, timer, word goal, funbox, difficulty and layout can all
  // live in the query string. Written through the same settings path as the
  // drawer, so a preset behaves exactly like the user having set it by hand.
  const applyPreset = (preset: Preset) => {
    if (preset.funbox !== undefined || preset.difficulty !== undefined) {
      const snapshot: Settings = {
        ...settingsRef.current,
        ...(preset.funbox === undefined ? {} : { funbox: preset.funbox }),
        ...(preset.difficulty === undefined ? {} : { difficulty: preset.difficulty }),
      };
      settingsRef.current = snapshot;
      updateSettings(snapshot);
    }
    if (preset.layout !== undefined) setKeyboardLayout(preset.layout);

    if (preset.text !== undefined) {
      // The same "a word goal wins over a timer" rule the panel and the encoder
      // use, so a share link cannot turn a bounded drill into a different test.
      const options = customRunOptions({
        durationSeconds: preset.time ?? null,
        wordGoal: preset.words ?? null,
      });
      startCustomRun(preset.text, options.durationMs, options.wordGoal);
      return;
    }
    if (preset.words !== undefined) {
      chooseWordGoal(preset.words);
      return;
    }
    if (preset.time !== undefined) chooseDuration(preset.time * 1000);
  };

  // The query string can ask for a specific run: `?daily=YYYY-MM-DD` opens that
  // day's challenge (which makes a shared link real — the seed comes from the
  // date, so both devices draw the same words), and `?mistakes=1` opens the drill
  // the progress page links to. Anything unrecognised is ignored.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("daily");
    if (isDayKey(requested)) {
      startDaily(requested);
      return;
    }
    if (params.get("mistakes") !== null) {
      startMistakeDrill();
      return;
    }

    const preset = decodePreset(window.location.search);
    if (preset !== null) applyPreset(preset);
    // Mount-only: the query string does not change under a running island.
  }, []);

  // Keep the address bar in step with the run: while a daily challenge is on
  // screen its day sits in the URL, so the address bar *is* the share link and a
  // reload reopens the same words. Leaving the challenge removes it again.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (dailyKey === null) url.searchParams.delete("daily");
    else url.searchParams.set("daily", dailyKey);
    window.history.replaceState(null, "", url);
  }, [dailyKey]);

  // One listener for the whole document: the first keystroke anywhere starts the
  // run, so there is nothing to click before the first word.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (document.documentElement.hasAttribute("data-tk-drawer")) return;

      const target = event.target as HTMLElement | null;
      if (target?.closest("input, select, button, a[href], [contenteditable='true']")) return;
      if (target?.matches("textarea:not([data-tk-input])")) return;

      const prefs = prefsRef.current;

      // Caps lock is not inert here: the built-in phonetic engine reads shifted
      // keys as different letters, so a locked keyboard every word wrong.
      if (prefs.capsLockWarning && typeof event.getModifierState === "function") {
        setCapsOn(event.getModifierState("CapsLock"));
      }

      // The restart key is a setting; `esc` is the default and the documented
      // shortcut, and `off` lets the browser keep the key entirely.
      const isRestartKey =
        (prefs.quickRestart === "esc" && event.key === "Escape") ||
        (prefs.quickRestart === "tab" && event.key === "Tab") ||
        (prefs.quickRestart === "enter" && event.key === "Enter");

      if (isRestartKey) {
        event.preventDefault();
        restart();
        return;
      }

      // Tab completes an endless run (monkeytype's zen convention) when it is not
      // busy being the restart key: the results screen then shows everything
      // typed so far. A timed or word-goal run ends on its own, so Tab is left
      // alone there.
      const current = modelRef.current;
      if (
        event.key === "Tab" &&
        current !== null &&
        current.bank !== null &&
        current.durationMs === null &&
        current.wordGoal === null &&
        current.session.state === "running"
      ) {
        event.preventDefault();
        apply({ type: "end", at: Date.now() });
        return;
      }

      const action: EngineAction = engineRef.current.translate({
        key: event.key,
        code: event.code,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        isComposing: event.isComposing,
      });

      const at = Date.now();

      switch (action.type) {
        case "append":
          event.preventDefault();
          applyWithSound({ type: "input", text: action.text, at });
          break;
        case "compose":
          event.preventDefault();
          applyWithSound({ type: "compose", text: action.text, composing: action.composing, at });
          break;
        case "backspace":
          event.preventDefault();
          // Confidence mode: `on` refuses to walk back into a committed word,
          // `max` refuses to delete at all.
          if (
            !allowsBackspace(prefs.confidenceMode, modelRef.current?.session.active.length ?? 0)
          ) {
            break;
          }
          applyWithSound({ type: "backspace", at });
          break;
        case "commit":
          event.preventDefault();
          applyWithSound({ type: "commit", at });
          break;
        case "ignore":
          // A Bangla character arrived from an installed keyboard while the
          // built-in engine was on: say so instead of dropping it silently.
          if (action.reason === "wrong-script") {
            setOsKeyboard(true);
            if (sound === "error" || sound === "both") playSound("error");
          }
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // The island loads on the first interaction, and the page's loader queues
  // keystrokes until this component can hear them. "Attached the window
  // listener above" is exactly what ready means, and the effects run in
  // declaration order — so announce it from an effect declared after that one.
  // The loader then replays its queue, and no keystroke typed during the load
  // is ever dropped.
  useEffect(() => {
    document.dispatchEvent(new CustomEvent(PRACTICE_READY_EVENT));
  }, []);

  // The tick drives the clock display, ends a timed run, and applies the
  // minimum speed and accuracy the user asked to be held to.
  useEffect(() => {
    if (model.session.state !== "running") return;

    const id = window.setInterval(() => {
      const at = Date.now();
      setNow(at);

      const live = modelRef.current;
      if (live !== null && (live.session.durationMs !== null || live.session.state === "running")) {
        const stats = sessionStats(live.session, at);

        // One speed sample per whole second elapsed: the basis of the
        // consistency score. Keyed by run, so a restart starts a fresh series.
        const runKey = `${live.session.startedAt ?? 0}:${live.text.id}`;
        if (samplesRef.current.key !== runKey) samplesRef.current = { key: runKey, values: [] };
        samplesRef.current.values = appendSpeedSample(
          samplesRef.current.values,
          stats.elapsedMs,
          stats.wpm,
        );

        const failure = minimumFailure(stats, { minWpm, minAccuracy });

        if (failure !== null) {
          setFailReason(failure);
          if (prefsRef.current.sound === "error" || prefsRef.current.sound === "both") {
            playSound("error", prefsRef.current.soundVolume);
          }
          setModel((current) => ({
            ...current,
            session: reduce(current.session, { type: "end", at }),
          }));
          return;
        }
      }

      setModel((current) => ({
        ...current,
        session: reduce(current.session, { type: "tick", at }),
      }));
    }, 250);

    return () => window.clearInterval(id);
  }, [model.session.state, minWpm, minAccuracy]);

  // Focus mode: while a run is on screen the surrounding chrome fades out. The
  // attribute is on the root because the header is rendered by Astro, not here.
  useEffect(() => {
    const active = focusMode && model.session.state === "running";
    if (active) document.documentElement.setAttribute("data-tk-focus", "on");
    else document.documentElement.removeAttribute("data-tk-focus");

    return () => document.documentElement.removeAttribute("data-tk-focus");
  }, [focusMode, model.session.state]);

  // The stream: as the caret approaches the end of the generated target, extend
  // it with a fresh line of words. This is the whole trick behind an endless run.
  // The trigger keeps three lines' worth of words ahead of the caret (about 36
  // words at full width), so the screen always shows a full block of text the
  // way monkeytype does instead of running dry after two lines.
  useEffect(() => {
    const { bank, session } = model;
    if (bank === null) return;
    if (session.state === "finished") return;
    if (session.target.length - session.committed.length > 3 * STREAM_BUFFER) return;

    setModel((current) => {
      if (current.bank === null) return current;

      // The extension inherits the run's pinned funbox, so a settings change
      // mid-run cannot mix two modes into one stream.
      const stream = extendStream(current.bank, current.session.target, current.funbox);
      return {
        ...current,
        bank: stream.handle,
        session: reduce(current.session, { type: "extend", words: stream.words, at: Date.now() }),
      };
    });
  }, [
    model.session.committed.length,
    model.session.target.length,
    model.session.state,
    model.funbox,
  ]);

  const { session } = model;
  const finished = session.state === "finished";
  const activeIndex = session.committed.length;
  // The weak drill is only meaningful once at least one mistake was recorded.
  const weakAvailable =
    lesson === undefined && customRun === null && topWeakKeyCount(loadErrorMap()) > 0;
  // The notebook is only drillable once at least one word has been missed.
  const mistakeAvailable =
    lesson === undefined && customRun === null && mistakeWords(loadRuns()).length > 0;
  // The adaptive drill needs something to build from: any miss at all.
  const adaptiveAvailable =
    lesson === undefined && customRun === null && (weakAvailable || mistakeAvailable);
  const stats = sessionStats(session, now);

  // The on-screen keyboard: which key to press next, and which keys have let the
  // learner down. The target word comes from the session, so the hint always
  // points at where the caret actually is.
  const keyboardTarget = currentTargetWord(session) ?? "";
  const keyboardHint = useMemo(() => {
    if (!keyboard || finished) return { codes: [] as string[], shift: false };
    if (mode === "avro-phonetic") {
      // The hint follows a spelling that reaches the target word, and reports the
      // keys with the shift state each one needs. Shift is highlighted as its own
      // key cap so `T` for ট cannot be mistaken for `t` for ত.
      const keys = nextRomanKeys(session.composing, keyboardTarget, {
        dictionary: liveWordDictionary,
      });
      const shift = keys.some((key) => key.shift);
      return {
        codes: [...keys.map((key) => key.code), ...(shift ? ["ShiftLeft"] : [])],
        shift,
      };
    }
    const hint = nextKeyHint(layoutById(keyboardLayout), keyboardTarget, session.active);
    return { codes: hint === null ? [] : [hint.code], shift: hint?.shift ?? false };
  }, [
    keyboard,
    finished,
    mode,
    keyboardLayout,
    session.composing,
    session.active,
    keyboardTarget,
    dictionaryReady,
  ]);

  const keyboardHeat = useMemo(
    () =>
      keyboard && mode !== "avro-phonetic"
        ? keyHeat(layoutById(keyboardLayout), loadErrorMap())
        : {},
    [keyboard, mode, keyboardLayout],
  );
  const keyboardPeak = useMemo(() => peakHeat(keyboardHeat), [keyboardHeat]);

  // Words typed correctly with no break, counting back from the caret.
  let combo = 0;
  for (let index = session.committed.length - 1; index >= 0; index -= 1) {
    if (!session.committed[index].correct) break;
    combo += 1;
  }
  // The rendered window: enough committed context to read back, and about
  // three lines of pending words at the fluid page width so the block looks
  // filled out. Rendering the whole target would grow without bound in an
  // infinite run.
  const windowStart = Math.max(0, activeIndex - (showAllLines ? 12 : 1));
  const windowEnd = Math.min(session.target.length, activeIndex + (showAllLines ? 36 : 12));
  const view = renderProgress(
    session.target.slice(windowStart, windowEnd),
    session.committed.slice(windowStart, windowEnd),
    session.active,
  );
  const mistakes = finished ? collectMistakes(session.committed, session.target) : [];
  const timed = model.durationMs !== null;
  const countdown = timed ? Math.max(0, (model.durationMs ?? 0) - stats.elapsedMs) : 0;

  // The gliding caret: after every render that moves the typing position,
  // measure the cluster the next keystroke lands on and slide the bar there.
  // A new run snaps instead of sliding — the bar belongs to the old text.
  useEffect(() => {
    const container = wordsRef.current;
    const caret = caretRef.current;
    if (container === null || caret === null) return;

    const anchor =
      caretStyle === "bar" && session.state !== "finished"
        ? container.querySelector<HTMLElement>("[data-tk-caret-anchor]")
        : null;

    if (anchor === null) {
      caret.style.display = "none";
      return;
    }

    const runKey = `${session.startedAt ?? 0}:${model.text.id}`;
    const snap = caretRunRef.current !== runKey;
    caretRunRef.current = runKey;

    caret.style.display = "block";
    caret.style.height = `${anchor.offsetHeight}px`;
    if (snap) caret.style.transitionDuration = "0ms";
    caret.style.transform = `translate(${anchor.offsetLeft}px, ${anchor.offsetTop}px)`;
    if (snap) {
      // Flush the snap before the transition duration comes back, so the
      // first real move after a restart animates from the right place.
      void caret.offsetWidth;
      caret.style.transitionDuration = "";
    }
  }, [
    caretStyle,
    session.state,
    session.startedAt,
    session.active,
    activeIndex,
    windowStart,
    model.text.id,
  ]);

  // A finished run is recorded exactly once: the key is the run's own identity, so
  // later re-renders (a resize, a settings broadcast) cannot double-count it.
  const recordedRef = useRef<string | null>(null);
  useEffect(() => {
    if (session.state !== "finished") return;

    const key = `${session.startedAt ?? 0}:${session.finishedAt ?? 0}:${model.text.id}`;
    if (recordedRef.current === key) return;
    recordedRef.current = key;

    // The test type and the previous best are read before this run is written,
    // so the comparison is against the record it is about to replace.
    const testType = testTypeOf(model);
    setPreviousBest(
      personalBests(loadRuns()).find((best) => best.testType === testType)?.bestWpm ?? null,
    );
    setFinalSamples(samplesRef.current.values.slice());

    recordRun(
      {
        id: newRunId(),
        ts: session.finishedAt ?? Date.now(),
        mode,
        textId: model.text.id,
        wpm: stats.wpm,
        kpm: stats.kpm,
        accuracy: stats.accuracy,
        // Time actually spent typing, which is what the results screen shows.
        durationMs: Math.round(stats.elapsedMs),
        testType,
        samples: samplesRef.current.values.slice(0, SAMPLE_LIMIT),
        errors: collectMistakes(session.committed, session.target).map((mistake) => ({
          word: mistake.target,
          expected: mistake.expected ?? "",
          typed: mistake.actual ?? "",
        })),
      },
      session.committed,
    );

    if (lesson !== undefined) {
      const passed = stats.accuracy >= lesson.passAccuracy;
      recordLessonResult(lesson.id, {
        accuracy: stats.accuracy,
        wpm: stats.wpm,
        passed,
        at: session.finishedAt ?? Date.now(),
      });
      setLessonRecord(loadLessonProgress()[lesson.id] ?? null);
    }
  }, [
    session.state,
    session.startedAt,
    session.finishedAt,
    model.text.id,
    mode,
    lesson,
    wordGoal,
    model.durationMs,
  ]);

  // A fresh run clears the reason: the notice belongs to the run that failed,
  // not to the next one.
  useEffect(() => {
    if (session.state === "idle") setFailReason(null);
  }, [session.state]);

  const focusInput = () => inputRef.current?.focus();

  const summary = finished
    ? `${t("results.wpm")} ${stats.wpm}, ${t("results.accuracy")} ${stats.accuracy}%, ${t(
        "results.time",
      )} ${formatDuration(stats.elapsedMs)}`
    : "";

  // In single-line mode the visible window slides with the caret; the stream
  // simply keeps that window populated forever.

  return (
    <div>
      {/* Toolbar: quiet, centred, one row. It fades out in focus mode. */}
      <div data-tk-chrome class="flex flex-wrap items-center justify-center gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">
          <span class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          {mode === "avro-phonetic" ? t("practice.mode.builtin") : t("practice.mode.system")}
          {mode === "avro-phonetic" && (
            <span class="rounded-pill bg-surface-2 px-2 py-0.5 text-[0.65rem] uppercase tracking-wide">
              {t("practice.mode.preview")}
            </span>
          )}
        </span>

        {/* Nothing installed, nothing converts: with the system keyboard the
            sentence “type English and Bangla comes out” is only true if a
            Bangla keyboard is already installed, so the offer to do the
            conversion here sits next to the mode it replaces. */}
        {mode === "system" && (
          <button
            type="button"
            title={t("practice.mode.builtinHint")}
            onClick={() => switchInputMode("avro-phonetic")}
            class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text"
          >
            {t("practice.switchToBuiltin")}
          </button>
        )}

        {/* Built-in mode is rule-driven, so the rule table is the lesson: the
            cheat sheet opens in a new tab, which is also the only way the
            learner can read it without losing the run in progress. */}
        {mode === "avro-phonetic" && (
          <a
            href={localizePath("/keyboard", lang)}
            target="_blank"
            rel="noreferrer"
            title={t("practice.cheatsheetHint")}
            class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text"
          >
            {t("practice.cheatsheet")}
          </a>
        )}

        {lesson !== undefined && (
          <>
            <span class="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">
              {t("lesson.criterion")}
              <span class="tabular-nums text-text">{lesson.passAccuracy}%</span>
            </span>

            {lessonRecord !== null && (
              <span class="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">
                {t("lesson.bestAccuracy")}
                <span class="tabular-nums text-text">{lessonRecord.bestAccuracy}%</span>
              </span>
            )}
          </>
        )}

        {lesson === undefined && (
          <div
            role="group"
            aria-label={t("practice.configBar")}
            class="flex flex-wrap items-center justify-center gap-2"
          >
            {/* Stream twists: monkeytype's @ punctuation / # numbers. They only
                shape a generated stream, so they sit out while a paste or a
                drill — a fixed target — is on screen. */}
            <div
              role="group"
              aria-label={t("settings.funbox")}
              class="inline-flex items-center rounded-pill border border-border bg-surface p-0.5"
            >
              <button
                type="button"
                aria-pressed={activeFunbox === "punctuation"}
                disabled={!infinite}
                onClick={() =>
                  toggleFunbox(activeFunbox === "punctuation" ? "none" : "punctuation")
                }
                class={`rounded-pill px-2.5 py-1 text-xs font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-40 ${
                  activeFunbox === "punctuation"
                    ? "bg-accent text-on-accent"
                    : "text-muted hover:text-text"
                }`}
              >
                @ {t("command.funbox.punctuation")}
              </button>
              <button
                type="button"
                aria-pressed={activeFunbox === "numbers"}
                disabled={!infinite}
                onClick={() => toggleFunbox(activeFunbox === "numbers" ? "none" : "numbers")}
                class={`rounded-pill px-2.5 py-1 text-xs font-medium transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-40 ${
                  activeFunbox === "numbers"
                    ? "bg-accent text-on-accent"
                    : "text-muted hover:text-text"
                }`}
              >
                # {t("command.funbox.numbers")}
              </button>
            </div>

            {/* Mode: monkeytype's time / words / zen / custom row. */}
            <div
              role="group"
              aria-label={t("practice.testMode")}
              class="inline-flex items-center rounded-pill border border-border bg-surface p-0.5"
            >
              {TEST_MODES.map((testMode) => (
                <button
                  key={testMode}
                  type="button"
                  aria-pressed={activeMode === testMode}
                  onClick={() => chooseMode(testMode)}
                  class={`rounded-pill px-2.5 py-1 text-xs font-medium transition-colors duration-150 ease-out ${
                    activeMode === testMode
                      ? "bg-accent text-on-accent"
                      : "text-muted hover:text-text"
                  }`}
                >
                  {t(`practice.modeChip.${testMode}`)}
                </button>
              ))}
            </div>

            {/* Durations for the active mode: seconds in time mode, word
                counts in words mode. Hidden while a paste or a drill — a fixed
                target of its own — is on screen. */}
            <div
              role="group"
              aria-label={activeMode === "words" ? t("practice.words") : t("practice.time")}
              class={`inline-flex items-center rounded-pill border border-border bg-surface p-0.5 ${
                infinite ? "" : "hidden"
              }`}
            >
              {activeMode === "words"
                ? WORD_GOALS.map((goal) => (
                    <button
                      key={goal}
                      type="button"
                      aria-pressed={wordGoal === goal}
                      onClick={() => chooseWordGoal(goal)}
                      class={`rounded-pill px-2.5 py-1 text-xs font-medium tabular-nums transition-colors duration-150 ease-out ${
                        wordGoal === goal
                          ? "bg-accent text-on-accent"
                          : "text-muted hover:text-text"
                      }`}
                    >
                      {formatNumeral(goal, numerals)}
                    </button>
                  ))
                : TIME_CHIPS.map((seconds) => (
                    <button
                      key={seconds}
                      type="button"
                      aria-pressed={model.durationMs === seconds * 1000}
                      onClick={() => chooseDuration(seconds * 1000)}
                      class={`rounded-pill px-2.5 py-1 text-xs font-medium tabular-nums transition-colors duration-150 ease-out ${
                        model.durationMs === seconds * 1000
                          ? "bg-accent text-on-accent"
                          : "text-muted hover:text-text"
                      }`}
                    >
                      {formatNumeral(seconds, numerals)}
                    </button>
                  ))}
            </div>
          </div>
        )}

        {lesson === undefined && customRun === null && (
          <>
            <button
              type="button"
              onClick={startAdaptiveDrill}
              disabled={!adaptiveAvailable}
              title={t("practice.adaptiveHint")}
              aria-label={t("practice.adaptive")}
              class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t("practice.adaptive")}
            </button>

            <button
              type="button"
              onClick={startWeakDrill}
              disabled={weakAvailable === false}
              title={t("practice.weakDrill")}
              aria-label={t("practice.weakDrill")}
              class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t("practice.weakDrill")}
            </button>

            <button
              type="button"
              onClick={startMistakeDrill}
              disabled={!mistakeAvailable}
              title={t("progress.notebookDrill")}
              aria-label={t("progress.notebookDrill")}
              class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t("progress.notebookDrill")}
            </button>
          </>
        )}

        {lesson === undefined && (
          <button
            type="button"
            onClick={() => startDaily(dayKey())}
            aria-pressed={dailyKey !== null}
            title={t("practice.dailyHint")}
            class={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-out ${
              dailyKey !== null
                ? "border-accent bg-accent text-on-accent"
                : "border-border bg-surface text-muted hover:text-text"
            }`}
          >
            {t("practice.daily")}
          </button>
        )}

        <button
          type="button"
          onClick={copyTestLink}
          title={t("practice.shareTestHint")}
          class={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-out ${
            linkState === "idle"
              ? "border-border bg-surface text-muted hover:text-text"
              : "border-accent bg-accent-soft text-text"
          }`}
        >
          {linkState === "idle"
            ? t("practice.shareTest")
            : linkState === "copied"
              ? t("practice.linkCopied")
              : t("practice.linkInAddress")}
        </button>

        <button
          type="button"
          onClick={toggleKeyboard}
          aria-pressed={keyboard}
          title={t("practice.keyboardHint")}
          class={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-out ${
            keyboard
              ? "border-accent bg-accent text-on-accent"
              : "border-border bg-surface text-muted hover:text-text"
          }`}
        >
          {t("practice.keyboard")}
        </button>

        <button
          type="button"
          onClick={restart}
          class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text"
        >
          {t("practice.restart")}
        </button>

        {customRun === null && (
          <button
            type="button"
            onClick={nextText}
            class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text"
          >
            {lesson === undefined ? t("practice.nextText") : t("lesson.nextDrill")}
          </button>
        )}

        {customRun !== null && (
          <span class="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">
            <span class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {t("custom.active")}
          </span>
        )}

        {customRun !== null && (
          <>
            {/* The saved pastes are a library now, so the panel that manages it
                needs a door of its own: the mode chip starts the last text
                instead of opening it. */}
            <button
              type="button"
              onClick={() => setCustomPanelOpen(true)}
              title={t("custom.libraryHint")}
              class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text"
            >
              {t("custom.library")}
            </button>

            <button
              type="button"
              onClick={useBuiltinTexts}
              class="rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:text-text"
            >
              {t("custom.useBuiltin")}
            </button>
          </>
        )}
      </div>

      {/* Custom text setup (Section 5.2.5): paste, validate, practise. */}
      {lesson === undefined && customPanelOpen && (
        <CustomText
          lang={lang}
          library={library}
          active={customRun !== null}
          storageOk={customStorageOk}
          onStart={startPanelRun}
          onSave={saveCustomItem}
          onDelete={deleteCustomItem}
          onClearAll={dropAllCustomText}
          onUseBuiltin={useBuiltinTexts}
          onClose={() => setCustomPanelOpen(false)}
        />
      )}

      {/* Typing area: borderless, monkeytype-style — the words are the UI. */}
      <div
        class="relative mt-6 rounded-card transition-colors duration-150 ease-out focus-within:outline-none"
        onClick={focusInput}
      >
        <div
          ref={wordsRef}
          lang="bn"
          role="group"
          aria-label={t("practice.typingArea")}
          class="typing-text relative flex select-none flex-wrap content-start gap-x-[0.7em] gap-y-3 px-5 py-6 sm:px-7 sm:py-8"
        >
          {/* The gliding bar caret: one element that slides between clusters
              (measured and moved by the effect below) instead of teleporting.
              The underline style keeps its own border on the letter. */}
          {caretStyle === "bar" && <span ref={caretRef} class="tk-caret" aria-hidden="true" />}
          {view.words.map((word, wordIndex) => {
            const nextCluster =
              word.status === "active"
                ? word.clusters.findIndex((cluster) => cluster.state !== "correct")
                : -1;
            const absoluteIndex = windowStart + wordIndex;
            // Memory mode: the word being typed and the one after it stay
            // visible, everything further ahead has to be held in the head.
            const hidden =
              model.funbox === "memory" &&
              word.status === "pending" &&
              absoluteIndex > activeIndex + 1;

            return (
              <span
                key={absoluteIndex}
                class={`inline-flex ${wordClass(word.status)}${hidden ? " invisible" : ""}`}
              >
                {word.clusters.map((cluster, clusterIndex) => {
                  const typo =
                    indicateTypos !== "off" && cluster.state === "wrong" ? cluster.typed : null;
                  const isNext = clusterIndex === nextCluster;
                  const classes = clusterClass(cluster.state, isNext, blindMode, caretStyle);
                  // The gliding caret anchors to this cluster.
                  const caretAnchor = isNext && caretStyle === "bar";

                  // Replace mode shows what was typed in place of the letter;
                  // below mode keeps the letter and prints the typo under it.
                  if (typo !== null && indicateTypos === "replace") {
                    return (
                      <span
                        key={clusterIndex}
                        class={classes}
                        data-tk-caret-anchor={caretAnchor ? "" : undefined}
                      >
                        {typo}
                      </span>
                    );
                  }

                  return (
                    <span
                      key={clusterIndex}
                      class={typo === null ? classes : `relative ${classes}`}
                      data-tk-caret-anchor={caretAnchor ? "" : undefined}
                    >
                      {cluster.target}
                      {typo !== null && (
                        <span
                          aria-hidden="true"
                          class="absolute start-0 top-full text-[0.5em] leading-none text-wrong"
                        >
                          {typo}
                        </span>
                      )}
                    </span>
                  );
                })}
                {!hideExtraLetters &&
                  word.extra.map((cluster, extraIndex) => (
                    <span
                      key={`extra-${extraIndex}`}
                      class={clusterClass("extra", false, blindMode, caretStyle)}
                    >
                      {cluster}
                    </span>
                  ))}
              </span>
            );
          })}
        </div>

        <textarea
          ref={inputRef}
          data-tk-input
          aria-label={t("practice.typingArea")}
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck={false}
          // Keystrokes are read from the window's `keydown`, never from this
          // field, so pasting into it cannot cheat a test — and blocking the
          // paste is a hostile signal to password managers and assistive tech
          // (Lighthouse's paste-preventing-inputs audit). The paste is allowed
          // and the field is emptied straight after, so nothing accumulates in
          // the invisible input.
          onInput={(event) => {
            event.currentTarget.value = "";
          }}
          onCompositionStart={() => setOsKeyboard(true)}
          onCompositionUpdate={() => setOsKeyboard(true)}
          class="absolute inset-0 h-full w-full cursor-text resize-none border-0 bg-transparent p-0 text-transparent caret-transparent outline-none"
        />
      </div>

      {/* On-screen keyboard: the next key, finger colours and the learner's own
          miss heat. It sits under the words, the way a physical keyboard would. */}
      {keyboard && (
        <>
          <OnScreenKeyboard
            mode={mode}
            layoutId={keyboardLayout}
            highlight={keyboardHint.codes}
            heat={keyboardHeat}
            peak={keyboardPeak}
            fingerColors={fingerColors}
            label={t("practice.keyboardLabel")}
            lang={lang}
          />

          {keyboardHint.shift && (
            <p class="mt-2 text-center text-xs text-muted">
              <kbd class="keycap">{t("practice.shift")}</kbd>
            </p>
          )}
        </>
      )}

      {/* Built-in mode: the Roman keystrokes behind the current word (Section 5.3) */}
      {mode === "avro-phonetic" && session.composing.length > 0 && (
        <p class="mt-3 text-sm text-muted">
          <span class="sr-only">{t("practice.composingLabel")}: </span>
          <span class="font-mono text-accent">{session.composing}</span>
          <span aria-hidden="true"> → </span>
          <span lang="bn" class="font-bangla text-text">
            {session.active}
          </span>
        </p>
      )}

      {session.state === "idle" && <p class="mt-3 text-sm text-muted">{t("practice.startHint")}</p>}

      {capsOn && capsLockWarning && session.state !== "finished" && (
        <p
          role="status"
          class="mt-3 rounded-card border border-accent-2/40 bg-surface-2 px-4 py-2.5 text-sm text-text"
        >
          {t("practice.capsLock")}
        </p>
      )}

      {session.warning === "latin" && (
        <div
          role="status"
          class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card border border-accent-2/40 bg-surface-2 px-4 py-2.5 text-sm text-text"
        >
          <span>{t("practice.latinWarning")}</span>
          {mode === "system" && (
            <button
              type="button"
              onClick={() => switchInputMode("avro-phonetic")}
              class="rounded-pill border border-border bg-surface px-3 py-1 text-xs font-medium text-text transition-colors duration-150 ease-out hover:border-accent"
            >
              {t("practice.switchToBuiltin")}
            </button>
          )}
        </div>
      )}

      {osKeyboard && mode === "avro-phonetic" && (
        <p
          role="status"
          class="mt-3 rounded-card border border-accent-2/40 bg-surface-2 px-4 py-2.5 text-sm text-text"
        >
          {t("practice.osKeyboardOn")}
        </p>
      )}

      {/* Live stats: only while the user wants them (monkeytype hides these by default). */}
      <div
        class={`mt-5 flex flex-wrap items-end gap-x-6 gap-y-3 border-t border-border pt-5 ${
          liveWpm ? "" : "hidden"
        }`}
      >
        <Stat label={t("practice.wpm")} value={formatNumeral(stats.wpm, numerals)} />
        <Stat
          label={t("practice.accuracy")}
          value={stats.targetClusters > 0 ? `${formatNumeral(stats.accuracy, numerals)}%` : "—"}
        />
        <Stat
          label={t("practice.time")}
          value={formatNumeral(formatDuration(timed ? countdown : stats.elapsedMs), numerals)}
        />
        <Stat label={t("practice.kpm")} value={formatNumeral(stats.kpm, numerals)} />
        <Stat label={t("practice.combo")} value={formatNumeral(combo, numerals)} />
        <Stat
          label={t("results.correct")}
          value={formatNumeral(`${stats.correctWords}/${session.committed.length}`, numerals)}
        />
      </div>

      {/* Words history while typing, for the people who want it always on. */}
      {wordHistory === "always" && !finished && session.committed.length > 0 && (
        <p
          lang="bn"
          class="mt-3 flex flex-wrap gap-x-2 gap-y-1 font-bangla text-sm leading-relaxed"
        >
          {session.committed.slice(-WORD_HISTORY_ROWS).map((word, index) => (
            <span key={index} class={word.correct ? "text-muted" : "text-wrong"}>
              {word.target}
            </span>
          ))}
        </p>
      )}

      <p aria-live="polite" class="sr-only">
        {summary}
      </p>

      {/* Results */}
      {finished && (
        <section
          aria-labelledby="results-heading"
          class="mt-6 rounded-card border border-border bg-surface p-6"
        >
          <h2 id="results-heading" class="text-sm font-semibold uppercase tracking-wide text-muted">
            {t("results.heading")}
          </h2>

          {failReason !== null && (
            <p
              role="status"
              class="mt-3 rounded-card border border-wrong/40 bg-surface-2 px-4 py-2.5 text-sm font-medium text-text"
            >
              {failReason === "wpm" ? t("results.failedWpm") : t("results.failedAccuracy")}
            </p>
          )}

          {lesson !== undefined && (
            <p
              role="status"
              class={`mt-3 rounded-card border px-4 py-2.5 text-sm font-medium text-text ${
                stats.accuracy >= lesson.passAccuracy
                  ? "border-accent/40 bg-accent-soft"
                  : "border-accent-2/40 bg-surface-2"
              }`}
            >
              {stats.accuracy >= lesson.passAccuracy ? t("lesson.passed") : t("lesson.failed")}
            </p>
          )}

          {previousBest !== null && stats.wpm > previousBest && (
            <p
              role="status"
              class="mt-3 rounded-card border border-accent/40 bg-accent-soft px-4 py-2.5 text-sm font-medium text-text"
            >
              {t("results.newBest")}{" "}
              <span class="font-semibold tabular-nums">
                {formatNumeral(previousBest, numerals)} WPM
              </span>
            </p>
          )}

          <div class="mt-4 flex flex-wrap items-end gap-x-8 gap-y-4">
            <div>
              <div class="text-5xl font-semibold tabular-nums leading-none text-accent">
                {formatNumeral(stats.wpm, numerals)}
              </div>
              <div class="mt-1 text-xs font-medium uppercase tracking-wide text-muted">
                {t("results.wpm")}
              </div>
            </div>
            <Stat
              label={t("results.accuracy")}
              value={`${formatNumeral(stats.accuracy, numerals)}%`}
            />
            <Stat
              label={t("results.time")}
              value={formatNumeral(formatDuration(stats.elapsedMs), numerals)}
            />
            <Stat label={t("results.kpm")} value={formatNumeral(stats.kpm, numerals)} />
            <Stat
              label={t("results.words")}
              value={`${stats.correctWords} ${t("results.correct").toLowerCase()} · ${stats.incorrectWords} ${t(
                "results.incorrect",
              ).toLowerCase()}`}
            />
            <Stat label={t("results.corrected")} value={String(stats.correctedMistakes)} />
            <Stat
              label={t("results.consistency")}
              value={`${formatNumeral(consistency(finalSamples), numerals)}%`}
            />
          </div>

          <div class="mt-5 border-t border-border pt-4">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-muted">
              {t("results.mistakes")}
            </h3>
            {mistakes.length === 0 ? (
              <p class="mt-2 text-sm text-muted">{t("results.noMistakes")}</p>
            ) : (
              <ul class="mt-2 grid gap-2">
                {mistakes.slice(0, 8).map((mistake) => (
                  <li
                    key={mistake.wordIndex}
                    class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
                  >
                    <span lang="bn" class="font-bangla text-xs text-muted">
                      {mistake.target}
                    </span>
                    <span class="text-xs text-muted">
                      {t("results.expected")}{" "}
                      <span lang="bn" class="font-bangla font-medium text-correct">
                        {mistake.expected ?? "—"}
                      </span>
                    </span>
                    <span class="text-xs text-muted">
                      {t("results.typed")}{" "}
                      <span lang="bn" class="font-bangla font-medium text-wrong">
                        {mistake.actual ?? "—"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {wordHistory !== "off" && session.committed.length > 0 && (
            <div class="mt-5 border-t border-border pt-4">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-muted">
                {t("results.history")}
              </h3>
              <p
                lang="bn"
                class="mt-2 flex flex-wrap gap-x-2 gap-y-1 font-bangla text-sm leading-relaxed"
              >
                {session.committed.slice(-WORD_HISTORY_ROWS).map((word, index) => (
                  <span key={index} class={word.correct ? "text-muted" : "text-wrong"}>
                    {word.target}
                  </span>
                ))}
              </p>
            </div>
          )}

          <p class="mt-4 text-xs leading-relaxed text-muted">
            {t("results.definitionWpm")} {t("results.definitionAccuracy")}
          </p>

          <div class="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={restart}
              class="rounded-control bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-opacity duration-150 ease-out hover:opacity-90"
            >
              {t("results.retry")}
            </button>
            {customRun === null ? (
              <button
                type="button"
                onClick={nextText}
                class="rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text transition-colors duration-150 ease-out hover:bg-surface-2"
              >
                {lesson === undefined ? t("results.newText") : t("lesson.nextDrill")}
              </button>
            ) : (
              <button
                type="button"
                onClick={useBuiltinTexts}
                class="rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-text transition-colors duration-150 ease-out hover:bg-surface-2"
              >
                {t("custom.useBuiltin")}
              </button>
            )}

            {/* A shareable PNG of this run, painted locally in the browser. */}
            <ShareResult
              label={t("results.share")}
              data={{
                wpm: stats.wpm,
                kpm: stats.kpm,
                accuracy: stats.accuracy,
                consistency: consistency(finalSamples),
                elapsedMs: stats.elapsedMs,
                testType: testTypeOf(model),
                mistakes: mistakes.map((mistake) => ({
                  target: mistake.target,
                  expected: mistake.expected ?? "",
                  typed: mistake.actual ?? "",
                })),
                lang,
                numerals,
              }}
            />
          </div>
        </section>
      )}

      <p data-tk-chrome class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        {quickRestart !== "off" && (
          <span>
            <kbd class="keycap">
              {quickRestart === "esc" ? "Esc" : quickRestart === "tab" ? "Tab" : "Enter"}
            </kbd>{" "}
            {t("practice.restart")}
          </span>
        )}
        {model.bank !== null && !timed && wordGoal === null && quickRestart !== "tab" && (
          <span>
            <kbd class="keycap">Tab</kbd> {t("practice.endTest")}
          </span>
        )}
        <span>{t("practice.offlineNote")}</span>
      </p>
    </div>
  );
}
