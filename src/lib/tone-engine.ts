// ── Ambient Tone Engine ───────────────────────────────────────────────────────
// Client-side only — always import dynamically or inside useEffect.

import * as Tone from "tone";
import {
  AmbientStyle,
  Instrument,
  STYLE_CONFIGS,
  getModalScale,
  getChordNotes,
  getNote,
  CHORD_VOICINGS,
} from "./ambient-theory";

export interface EngineConfig {
  style: AmbientStyle;
  instruments: Instrument[];
  key: string;
  tempo: number;
}

type NoteEvent = {
  time: string;
  note: string | string[];
  duration: string;
  velocity: number;
};

// ── Engine class ──────────────────────────────────────────────────────────────

export class AmbientToneEngine {
  private parts: Tone.Part[] = [];
  private nodes: Tone.ToneAudioNode[] = [];
  private reverb!: Tone.Reverb;
  private master!: Tone.Limiter;

  // ── Public ──────────────────────────────────────────────────────────────────

  async start(config: EngineConfig): Promise<void> {
    await Tone.start();
    this.stop();

    // Shared reverb — large hall, very wet for ambient wash
    this.reverb = new Tone.Reverb({ decay: 8, wet: 0.65 });
    await this.reverb.generate();
    this.nodes.push(this.reverb);

    this.master = new Tone.Limiter(-3).toDestination();
    this.nodes.push(this.master);

    this.reverb.connect(this.master);

    const transport = Tone.getTransport();
    transport.bpm.value = config.tempo;
    transport.swing = 0;

    for (const instrument of config.instruments) {
      this.buildInstrument(instrument, config);
    }

    transport.start("+0.1");
  }

  stop(): void {
    const transport = Tone.getTransport();
    transport.stop();
    transport.cancel();
    for (const p of this.parts) p.dispose();
    this.parts = [];
    for (const n of this.nodes) n.dispose();
    this.nodes = [];
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  private track<T extends Tone.ToneAudioNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  private schedulePart(
    events: NoteEvent[],
    cb: (time: number, e: NoteEvent) => void,
    loopEnd = "8m"
  ): void {
    const part = new Tone.Part<NoteEvent>(cb, events);
    part.loop = true;
    part.loopEnd = loopEnd;
    part.start(0);
    this.parts.push(part);
  }

  private buildInstrument(inst: Instrument, cfg: EngineConfig): void {
    switch (inst) {
      case "harp":    return this.buildHarp(cfg.key, cfg.style);
      case "pad":     return this.buildPad(cfg.key, cfg.style);
      case "piano":   return this.buildPiano(cfg.key, cfg.style);
      case "strings": return this.buildStrings(cfg.key, cfg.style);
      case "bells":   return this.buildBells(cfg.key, cfg.style);
      case "bass":    return this.buildBass(cfg.key, cfg.style);
    }
  }

  // ── Harp ──────────────────────────────────────────────────────────────────────
  // Ascending arpeggios — plucked triangle wave, percussive decay, no sustain

  private buildHarp(key: string, style: AmbientStyle): void {
    const synth = this.track(
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.001, decay: 3.0, sustain: 0.0, release: 2.0 },
        volume: -10,
      }).connect(this.reverb)
    );

    const cfg = STYLE_CONFIGS[style];
    const events: NoteEvent[] = [];

    cfg.progression.forEach((spec, chordIdx) => {
      const bar = chordIdx * 2; // each chord lasts 2 bars
      const chordNotes = getChordNotes(key, spec, 4);
      // Add the octave above root for a full sweep
      const topNote = getNote(key, spec.semitones, 5);
      const arpNotes = [...chordNotes, topNote];

      // Ascending arpeggio spread over 2 bars (8 beats)
      arpNotes.forEach((note, i) => {
        const beat = i * (7 / (arpNotes.length - 1));
        const b = Math.floor(beat);
        const s = Math.round((beat % 1) * 4);
        events.push({
          time: `${bar}:${b}:${s}`,
          note,
          duration: "2n",
          velocity: 0.45 + i * 0.06,
        });
      });

      // Second pass — gentle repeat midway through bar 2
      if (Math.random() < 0.55) {
        const pick = chordNotes[Math.floor(Math.random() * chordNotes.length)];
        events.push({
          time: `${bar + 1}:2:0`,
          note: pick,
          duration: "2n",
          velocity: 0.32,
        });
      }
    });

    this.schedulePart(events, (time, e) => {
      (synth as Tone.PolySynth).triggerAttackRelease(
        Array.isArray(e.note) ? e.note : [e.note],
        e.duration,
        time,
        e.velocity
      );
    });
  }

  // ── Pad ───────────────────────────────────────────────────────────────────────
  // Slow swell chords — sine oscillator, very long attack/release

  private buildPad(key: string, style: AmbientStyle): void {
    const chorus = this.track(new Tone.Chorus({ frequency: 0.3, delayTime: 8, depth: 0.6, wet: 0.5 }));
    (chorus as Tone.Chorus).start();
    chorus.connect(this.reverb);

    const synth = this.track(
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "sine" },
        envelope: { attack: 2.0, decay: 0.1, sustain: 0.8, release: 4.0 },
        volume: -14,
      }).connect(chorus)
    );

    const cfg = STYLE_CONFIGS[style];
    const events: NoteEvent[] = [];

    cfg.progression.forEach((spec, chordIdx) => {
      const bar = chordIdx * 2;
      const chordNotes = getChordNotes(key, spec, 4);
      events.push({
        time: `${bar}:0:0`,
        note: chordNotes,
        duration: "2m",
        velocity: 0.55,
      });
    });

    this.schedulePart(events, (time, e) => {
      (synth as Tone.PolySynth).triggerAttackRelease(
        e.note as string[],
        e.duration,
        time,
        e.velocity
      );
    });
  }

  // ── Piano ─────────────────────────────────────────────────────────────────────
  // Sparse modal melody notes — gentle, spaced out, never hurried

  private buildPiano(key: string, style: AmbientStyle): void {
    const synth = this.track(
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.005, decay: 1.5, sustain: 0.2, release: 3.0 },
        volume: -16,
      }).connect(this.reverb)
    );

    const scale = getModalScale(key, style, 4);
    const scaleHigh = getModalScale(key, style, 5);
    const allNotes = [...scale, ...scaleHigh];

    const events: NoteEvent[] = [];

    // 8 bars, ~3-4 notes per bar — sparse and meditative
    for (let bar = 0; bar < 8; bar++) {
      const notesThisBar = 2 + Math.floor(Math.random() * 2);
      const usedBeats = new Set<number>();

      for (let n = 0; n < notesThisBar; n++) {
        let beat: number;
        do { beat = Math.floor(Math.random() * 4); } while (usedBeats.has(beat));
        usedBeats.add(beat);

        const note = allNotes[Math.floor(Math.random() * allNotes.length)];
        events.push({
          time: `${bar}:${beat}:0`,
          note,
          duration: "2n",
          velocity: 0.3 + Math.random() * 0.2,
        });
      }
    }

    this.schedulePart(events, (time, e) => {
      (synth as Tone.PolySynth).triggerAttackRelease(
        e.note as string,
        e.duration,
        time,
        e.velocity
      );
    });
  }

  // ── Strings ───────────────────────────────────────────────────────────────────
  // Sustained chord pads — slow bow attack, lowpass filtered sawtooth

  private buildStrings(key: string, style: AmbientStyle): void {
    const filter = this.track(
      new Tone.Filter({ type: "lowpass", frequency: 1800, rolloff: -24 })
    );
    filter.connect(this.reverb);

    const synth = this.track(
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "sawtooth" },
        envelope: { attack: 0.8, decay: 0.1, sustain: 0.9, release: 2.5 },
        volume: -18,
      }).connect(filter)
    );

    const cfg = STYLE_CONFIGS[style];
    const events: NoteEvent[] = [];

    cfg.progression.forEach((spec, chordIdx) => {
      const bar = chordIdx * 2;
      // Strings sit in middle register — octave 3
      const chordNotes = getChordNotes(key, spec, 3);
      events.push({
        time: `${bar}:0:0`,
        note: chordNotes,
        duration: "2m",
        velocity: 0.5,
      });
    });

    this.schedulePart(events, (time, e) => {
      (synth as Tone.PolySynth).triggerAttackRelease(
        e.note as string[],
        e.duration,
        time,
        e.velocity
      );
    });
  }

  // ── Bells ─────────────────────────────────────────────────────────────────────
  // Occasional sparkle — high register, percussive, very sparse

  private buildBells(key: string, style: AmbientStyle): void {
    const synth = this.track(
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "sine" },
        envelope: { attack: 0.001, decay: 2.0, sustain: 0.0, release: 3.0 },
        volume: -14,
      }).connect(this.reverb)
    );

    const scale = getModalScale(key, style, 5);
    const scaleTop = getModalScale(key, style, 6);
    const bellNotes = [...scale, ...scaleTop];

    const events: NoteEvent[] = [];

    // Very sparse — 1-2 notes per 2-bar section, probabilistic
    for (let bar = 0; bar < 8; bar += 2) {
      if (Math.random() < 0.65) {
        const beat = Math.floor(Math.random() * 8);
        const actualBar = bar + Math.floor(beat / 4);
        const actualBeat = beat % 4;
        const note = bellNotes[Math.floor(Math.random() * bellNotes.length)];
        events.push({
          time: `${actualBar}:${actualBeat}:0`,
          note,
          duration: "1n",
          velocity: 0.25 + Math.random() * 0.2,
        });
      }
    }

    // Always have at least a few
    if (events.length < 2) {
      events.push({ time: "0:2:0", note: bellNotes[2] ?? bellNotes[0], duration: "1n", velocity: 0.3 });
      events.push({ time: "4:0:0", note: bellNotes[4] ?? bellNotes[0], duration: "1n", velocity: 0.28 });
    }

    this.schedulePart(events, (time, e) => {
      (synth as Tone.PolySynth).triggerAttackRelease(
        e.note as string,
        e.duration,
        time,
        e.velocity
      );
    });
  }

  // ── Bass ──────────────────────────────────────────────────────────────────────
  // Sustained root drone — sine wave, deep, barely moving

  private buildBass(key: string, style: AmbientStyle): void {
    const synth = this.track(
      new Tone.MonoSynth({
        oscillator: { type: "sine" },
        filter: { type: "lowpass", frequency: 200, Q: 0.8 },
        envelope: { attack: 0.5, decay: 0.1, sustain: 1.0, release: 3.0 },
        filterEnvelope: {
          attack: 0.5, decay: 0.2, sustain: 0.8, release: 2.0,
          baseFrequency: 60, octaves: 1.5,
        },
        volume: -6,
      }).connect(this.reverb)
    );

    const cfg = STYLE_CONFIGS[style];
    const events: NoteEvent[] = [];

    cfg.progression.forEach((spec, chordIdx) => {
      const bar = chordIdx * 2;
      const bassNote = getNote(key, spec.semitones, 2);
      events.push({
        time: `${bar}:0:0`,
        note: bassNote,
        duration: "2m",
        velocity: 0.7,
      });
    });

    this.schedulePart(events, (time, e) => {
      (synth as Tone.MonoSynth).triggerAttackRelease(
        e.note as string,
        e.duration,
        time,
        e.velocity
      );
    });
  }
}
