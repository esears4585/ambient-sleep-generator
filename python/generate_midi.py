#!/usr/bin/env python3
"""
Random Blues MIDI Generator
Usage: python generate_midi.py --style chicago --key E --tempo 105 --output blues.mid

Styles: delta, piedmont, chicago, jump, texas
Keys:   C, C#, D, D#, E, F, F#, G, G#, A, A#, B
"""

import argparse
import sys
from midiutil import MIDIFile

# ── Music theory constants ──────────────────────────────────────────────────

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
BLUES_INTERVALS  = [0, 3, 5, 6, 7, 10]   # blues scale: 1 b3 4 b5 5 b7
MAJOR_TRIAD      = [0, 4, 7]
DOM7_CHORD       = [0, 4, 7, 10]

STANDARD_12BAR   = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7]
QUICK_CHANGE     = [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7]

STYLE_TEMPOS = {
    "delta":    75,
    "piedmont": 95,
    "chicago": 105,
    "jump":    138,
    "texas":   100,
}

STYLE_SWING = {
    "delta":    0.15,
    "piedmont": 0.10,
    "chicago":  0.50,
    "jump":     0.60,
    "texas":    0.30,
}


def note_index(name: str) -> int:
    return NOTE_NAMES.index(name)


def midi_note(root: str, semitones: int, octave: int) -> int:
    """Return MIDI note number. Middle C (C4) = 60."""
    root_idx   = note_index(root)
    total      = root_idx + semitones
    note_idx   = total % 12
    oct_offset = total // 12
    return 12 * (octave + oct_offset + 1) + note_idx


def get_progression(key: str, style: str) -> list[str]:
    prog = QUICK_CHANGE if style in ("chicago", "jump") else STANDARD_12BAR
    return [NOTE_NAMES[(note_index(key) + i) % 12] for i in prog]


def get_blues_scale(key: str, octave: int) -> list[int]:
    return [midi_note(key, i, octave) for i in BLUES_INTERVALS]


def swing_offset(beat_frac: float, swing: float) -> float:
    """Adjust offbeat 8th note by swing amount (0=straight, 0.67=triplet)."""
    if abs(beat_frac - 0.5) < 0.01:
        return 0.5 + (swing * 0.17)
    return beat_frac


# ── Track builders ──────────────────────────────────────────────────────────

def add_guitar_track(midi: MIDIFile, track: int, key: str, style: str, swing: float):
    ch   = 0
    vol  = 90
    prog = get_progression(key, style)

    for bar, chord_root in enumerate(prog):
        root  = midi_note(chord_root, 0, 2)
        fifth = midi_note(chord_root, 7, 2)
        sixth = midi_note(chord_root, 9, 2)
        scale = get_blues_scale(key, 3)

        if style == "delta":
            import random
            for beat in [0.0, 1.5, 3.0]:
                note = random.choice(scale)
                midi.addNote(track, ch, note, bar * 4 + beat, 1.5, vol - 10)
        elif style == "piedmont":
            bass  = midi_note(chord_root, 0, 2)
            third = midi_note(chord_root, 4, 3)
            fth   = midi_note(chord_root, 7, 3)
            for beat in range(4):
                n = bass if beat % 2 == 0 else third
                midi.addNote(track, ch, n, bar * 4 + beat, 0.9, vol - 5)
                if beat % 2 == 0:
                    off = swing_offset(0.5, swing)
                    midi.addNote(track, ch, fth, bar * 4 + beat + off, 0.4, vol - 20)
        else:
            for beat in range(4):
                t1 = bar * 4 + beat
                t2 = t1 + swing_offset(0.5, swing)
                midi.addNote(track, ch, root, t1, 0.45, vol)
                midi.addNote(track, ch, fifth if beat % 2 == 0 else sixth, t2, 0.45, vol - 12)


def add_bass_track(midi: MIDIFile, track: int, key: str, style: str):
    ch   = 1
    vol  = 95
    prog = get_progression(key, style)

    for bar, chord_root in enumerate(prog):
        root  = midi_note(chord_root, 0, 2)
        third = midi_note(chord_root, 4, 2)
        fifth = midi_note(chord_root, 7, 2)
        flat7 = midi_note(chord_root, 10, 2)

        if style in ("chicago", "jump"):
            for beat, note in enumerate([root, third, fifth, flat7]):
                midi.addNote(track, ch, note, bar * 4 + beat, 0.9, vol)
        else:
            midi.addNote(track, ch, root,  bar * 4 + 0, 1.9, vol)
            midi.addNote(track, ch, fifth, bar * 4 + 2, 1.9, vol - 8)


def add_drums_track(midi: MIDIFile, track: int, style: str, swing: float):
    ch    = 9   # MIDI channel 10 = drums
    KICK  = 36
    SNARE = 38
    HIHAT = 42

    for bar in range(12):
        # Kick on 1 & 3
        midi.addNote(track, ch, KICK,  bar * 4 + 0, 0.45, 100)
        midi.addNote(track, ch, KICK,  bar * 4 + 2, 0.45, 90)
        # Snare on 2 & 4
        midi.addNote(track, ch, SNARE, bar * 4 + 1, 0.45, 88)
        midi.addNote(track, ch, SNARE, bar * 4 + 3, 0.45, 85)
        # Hi-hat
        if style in ("chicago", "jump"):
            for beat in range(4):
                midi.addNote(track, ch, HIHAT, bar * 4 + beat,                     0.4, 65)
                midi.addNote(track, ch, HIHAT, bar * 4 + beat + swing_offset(0.5, swing), 0.4, 55)
        else:
            for beat in range(0, 4, 2):
                off = swing_offset(0.5, swing)
                midi.addNote(track, ch, HIHAT, bar * 4 + beat + off, 0.4, 50)


def add_keyboard_track(midi: MIDIFile, track: int, key: str, style: str, swing: float):
    ch   = 2
    vol  = 70
    prog = get_progression(key, style)

    for bar, chord_root in enumerate(prog):
        chord = [midi_note(chord_root, i, 3) for i in DOM7_CHORD]
        if style == "jump":
            offbeat = swing_offset(0.5, swing)
            for note in chord:
                midi.addNote(track, ch, note, bar * 4 + 1 + offbeat, 0.35, vol)
                midi.addNote(track, ch, note, bar * 4 + 3 + offbeat, 0.35, vol - 5)
        else:
            for note in chord:
                midi.addNote(track, ch, note, bar * 4 + 1, 0.35, vol)
                midi.addNote(track, ch, note, bar * 4 + 3, 0.35, vol - 5)


def add_sax_track(midi: MIDIFile, track: int, key: str, style: str, swing: float):
    import random
    ch    = 3
    vol   = 80
    scale = get_blues_scale(key, 4)

    for bar in range(0, 12, 2):
        phrase_len = random.randint(3, 6)
        for i in range(phrase_len):
            note = random.choice(scale)
            beat = (i * 1.2) % 4
            dur  = 0.9 if i == phrase_len - 1 else 0.4
            midi.addNote(track, ch, note, bar * 4 + beat, dur, vol - random.randint(0, 15))


def add_harmonica_track(midi: MIDIFile, track: int, key: str, style: str):
    import random
    ch    = 4
    vol   = 75
    scale = get_blues_scale(key, 4)

    phrase_bars = [0, 4, 8] if style == "delta" else [0, 2, 4, 8, 10]
    for start_bar in phrase_bars:
        length = random.randint(3, 5)
        for i in range(length):
            note = random.choice(scale)
            beat = (i * 1.0) % 4
            dur  = 0.8 if i == length - 1 else 0.35
            midi.addNote(track, ch, note, start_bar * 4 + beat, dur, vol)


# ── Instrument → MIDI program ────────────────────────────────────────────────

PROGRAMS = {
    "guitar":    25,  # Acoustic Guitar (steel)
    "harmonica": 22,  # Harmonica
    "bass":       32, # Acoustic Bass
    "keyboard":    0, # Acoustic Grand Piano
    "saxophone":  65, # Alto Sax
}


# ── Main ─────────────────────────────────────────────────────────────────────

def generate(style: str, key: str, tempo: int, output: str, instruments: list[str]):
    if key not in NOTE_NAMES:
        print(f"Error: key '{key}' not recognized. Use one of: {', '.join(NOTE_NAMES)}", file=sys.stderr)
        sys.exit(1)

    swing = STYLE_SWING.get(style, 0.3)

    # One track per instrument + 1 drum track
    num_tracks = len(instruments)
    midi = MIDIFile(num_tracks)

    track = 0
    for inst in instruments:
        midi.addTempo(track, 0, tempo)
        if inst in PROGRAMS:
            midi.addProgramChange(track, track if inst != "bass" else 1, 0, PROGRAMS[inst])

        if inst == "guitar":
            add_guitar_track(midi, track, key, style, swing)
        elif inst == "harmonica":
            add_harmonica_track(midi, track, key, style)
        elif inst == "bass":
            add_bass_track(midi, track, key, style)
        elif inst == "drums":
            add_drums_track(midi, track, style, swing)
        elif inst == "keyboard":
            add_keyboard_track(midi, track, key, style, swing)
        elif inst == "saxophone":
            add_sax_track(midi, track, key, style, swing)

        track += 1

    with open(output, "wb") as f:
        midi.writeFile(f)

    print(f"✓ Wrote {output}  [{style.title()} Blues · Key of {key} · {tempo} BPM]")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate a random blues MIDI file")
    parser.add_argument("--style",   default="chicago",
                        choices=["delta", "piedmont", "chicago", "jump", "texas"])
    parser.add_argument("--key",     default="E")
    parser.add_argument("--tempo",   type=int, default=0,
                        help="BPM (0 = use style default)")
    parser.add_argument("--output",  default="blues.mid")
    parser.add_argument("--instruments", nargs="+",
                        default=["guitar", "bass", "drums", "harmonica"],
                        choices=["guitar", "harmonica", "bass", "drums", "keyboard", "saxophone"])
    args = parser.parse_args()

    bpm = args.tempo if args.tempo > 0 else STYLE_TEMPOS[args.style]
    generate(args.style, args.key, bpm, args.output, args.instruments)
