// ── Ambient / Sleep Music Theory ─────────────────────────────────────────────

export type AmbientStyle =
  | "deep-sleep"
  | "lucid-dream"
  | "forest"
  | "ocean"
  | "starfield";

export type Instrument =
  | "harp"
  | "pad"
  | "piano"
  | "strings"
  | "bells"
  | "bass";

export interface ChordSpec {
  semitones: number;           // interval from key root
  type: "maj7" | "min7" | "sus2";
}

export interface StyleConfig {
  name: string;
  tagline: string;
  description: string;
  modeName: string;
  availableInstruments: Instrument[];
  defaultInstruments: Instrument[];
  tempoRange: { min: number; max: number };
  keys: string[];
  progression: ChordSpec[];    // 4 chords × 2 bars = 8-bar loop
  accentColor: string;
  glowColor: string;
  orbGradient: [string, string];
}

// ── Modal scale intervals ─────────────────────────────────────────────────────

export const MODES = {
  aeolian:    [0, 2, 3, 5, 7, 8, 10],   // natural minor — dark, peaceful
  lydian:     [0, 2, 4, 6, 7, 9, 11],   // raised 4th — dreamy, floating
  dorian:     [0, 2, 3, 5, 7, 9, 10],   // minor + raised 6th — earthy
  ionian:     [0, 2, 4, 5, 7, 9, 11],   // major — open, bright
  pentatonic: [0, 2, 4, 7, 9],          // no tritone — vast, open
};

// ── Chord voicing intervals ───────────────────────────────────────────────────

export const CHORD_VOICINGS: Record<ChordSpec["type"], number[]> = {
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  sus2: [0, 2, 7, 12],
};

// ── Style configs ─────────────────────────────────────────────────────────────

export const STYLE_CONFIGS: Record<AmbientStyle, StyleConfig> = {
  "deep-sleep": {
    name: "Deep Sleep",
    tagline: "Aeolian · Dark & Peaceful",
    description:
      "Slow, minimal drones in natural minor. Let your mind dissolve into stillness.",
    modeName: "Aeolian",
    availableInstruments: ["pad", "harp", "bass", "strings", "bells"],
    defaultInstruments: ["pad", "harp", "bass"],
    tempoRange: { min: 40, max: 52 },
    keys: ["A", "D", "E", "B"],
    progression: [
      { semitones: 0,  type: "min7" },
      { semitones: 10, type: "maj7" },
      { semitones: 8,  type: "maj7" },
      { semitones: 10, type: "maj7" },
    ],
    accentColor: "#7B5EA7",
    glowColor: "oklch(0.50 0.18 290 / 0.55)",
    orbGradient: ["oklch(0.55 0.18 300)", "oklch(0.20 0.12 270)"],
  },
  "lucid-dream": {
    name: "Lucid Dream",
    tagline: "Lydian · Floating & Ethereal",
    description:
      "Raised fourth creates an otherworldly suspension. Weightless, luminous.",
    modeName: "Lydian",
    availableInstruments: ["harp", "pad", "bells", "piano", "strings"],
    defaultInstruments: ["harp", "pad", "bells"],
    tempoRange: { min: 52, max: 68 },
    keys: ["C", "G", "D", "F"],
    progression: [
      { semitones: 0,  type: "maj7" },
      { semitones: 2,  type: "maj7" },
      { semitones: 7,  type: "maj7" },
      { semitones: 0,  type: "maj7" },
    ],
    accentColor: "#5B8AE0",
    glowColor: "oklch(0.58 0.18 250 / 0.55)",
    orbGradient: ["oklch(0.72 0.14 260)", "oklch(0.28 0.14 240)"],
  },
  "forest": {
    name: "Forest",
    tagline: "Dorian · Earthy & Grounded",
    description:
      "Minor with a lifted sixth — the sound of ancient trees and morning mist.",
    modeName: "Dorian",
    availableInstruments: ["pad", "piano", "strings", "harp", "bass", "bells"],
    defaultInstruments: ["pad", "piano", "strings"],
    tempoRange: { min: 48, max: 62 },
    keys: ["D", "G", "A", "E"],
    progression: [
      { semitones: 0,  type: "min7" },
      { semitones: 3,  type: "maj7" },
      { semitones: 10, type: "maj7" },
      { semitones: 5,  type: "min7" },
    ],
    accentColor: "#3A8A5F",
    glowColor: "oklch(0.52 0.14 155 / 0.55)",
    orbGradient: ["oklch(0.55 0.14 155)", "oklch(0.20 0.10 140)"],
  },
  "ocean": {
    name: "Ocean Drift",
    tagline: "Ionian · Open & Flowing",
    description:
      "Warm major harmonics that ebb and flow. Like breathing with the tide.",
    modeName: "Ionian",
    availableInstruments: ["harp", "pad", "piano", "strings", "bass", "bells"],
    defaultInstruments: ["harp", "pad", "piano"],
    tempoRange: { min: 46, max: 60 },
    keys: ["G", "C", "D", "F"],
    progression: [
      { semitones: 0, type: "maj7" },
      { semitones: 7, type: "maj7" },
      { semitones: 9, type: "min7" },
      { semitones: 5, type: "maj7" },
    ],
    accentColor: "#2B8A9A",
    glowColor: "oklch(0.55 0.12 210 / 0.55)",
    orbGradient: ["oklch(0.60 0.12 210)", "oklch(0.22 0.10 230)"],
  },
  "starfield": {
    name: "Starfield",
    tagline: "Pentatonic · Vast & Open",
    description:
      "No tritone, no tension. Pure space — sparse notes drifting through silence.",
    modeName: "Pentatonic",
    availableInstruments: ["pad", "bells", "piano", "strings", "bass"],
    defaultInstruments: ["pad", "bells", "bass"],
    tempoRange: { min: 38, max: 50 },
    keys: ["E", "A", "C", "G"],
    progression: [
      { semitones: 0, type: "sus2" },
      { semitones: 7, type: "sus2" },
      { semitones: 0, type: "sus2" },
      { semitones: 7, type: "sus2" },
    ],
    accentColor: "#1A5FA0",
    glowColor: "oklch(0.48 0.14 240 / 0.55)",
    orbGradient: ["oklch(0.50 0.14 250)", "oklch(0.12 0.08 255)"],
  },
};

export const AMBIENT_STYLES: AmbientStyle[] = [
  "deep-sleep",
  "lucid-dream",
  "forest",
  "ocean",
  "starfield",
];

export const INSTRUMENT_LABELS: Record<Instrument, string> = {
  harp:    "Harp",
  pad:     "Pad",
  piano:   "Piano",
  strings: "Strings",
  bells:   "Bells",
  bass:    "Bass",
};

// ── Note utilities ─────────────────────────────────────────────────────────────

const NOTE_NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];

export function noteIndex(name: string): number {
  return NOTE_NAMES.indexOf(name);
}

export function noteName(index: number): string {
  return NOTE_NAMES[((index % 12) + 12) % 12];
}

export function getNote(root: string, semitones: number, octave: number): string {
  const rootIdx = noteIndex(root);
  const total   = rootIdx + semitones;
  const idx     = ((total % 12) + 12) % 12;
  const oct     = octave + Math.floor(total / 12);
  return `${NOTE_NAMES[idx]}${oct}`;
}

/** Returns the modal scale for a key as playable note strings. */
export function getModalScale(
  key: string,
  style: AmbientStyle,
  octave: number
): string[] {
  const modeKey: keyof typeof MODES =
    style === "deep-sleep" ? "aeolian"
    : style === "lucid-dream" ? "lydian"
    : style === "forest" ? "dorian"
    : style === "ocean" ? "ionian"
    : "pentatonic";

  return MODES[modeKey].map(i => getNote(key, i, octave));
}

/** Returns chord note strings for a given chord spec rooted on `key`. */
export function getChordNotes(
  key: string,
  spec: ChordSpec,
  octave: number
): string[] {
  const chordRoot = noteName(noteIndex(key) + spec.semitones);
  return CHORD_VOICINGS[spec.type].map(i => getNote(chordRoot, i, octave));
}

export function randomKey(style: AmbientStyle): string {
  const keys = STYLE_CONFIGS[style].keys;
  return keys[Math.floor(Math.random() * keys.length)];
}

export function randomTempo(style: AmbientStyle): number {
  const { min, max } = STYLE_CONFIGS[style].tempoRange;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
