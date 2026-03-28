"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  AmbientStyle,
  Instrument,
  AMBIENT_STYLES,
  STYLE_CONFIGS,
  INSTRUMENT_LABELS,
  randomKey,
  randomTempo,
} from "@/lib/ambient-theory";
import type { AmbientToneEngine, EngineConfig } from "@/lib/tone-engine";

// ── Section labels ──────────────────────────────────────────────────────────

const SECTION_LABELS = ["I", "II", "III", "IV"];

// ── Main component ──────────────────────────────────────────────────────────

export default function SleepMusicGenerator() {
  const [playing, setPlaying]         = useState(false);
  const [loading, setLoading]         = useState(false);
  const [style, setStyle]             = useState<AmbientStyle>("deep-sleep");
  const [key, setKey]                 = useState<string>("A");
  const [tempo, setTempo]             = useState<number>(46);
  const [section, setSection]         = useState(0);
  const [instruments, setInstruments] = useState<Set<Instrument>>(
    new Set(STYLE_CONFIGS["deep-sleep"].defaultInstruments)
  );

  const engineRef  = useRef<AmbientToneEngine | null>(null);
  const sectionRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // iOS requires AudioContext.resume() in direct response to a user gesture.
  // Prime it on the first touch so it's already running when play is pressed.
  useEffect(() => {
    const unlock = () => import("tone").then(({ start }) => start());
    document.addEventListener("touchstart", unlock, { once: true });
    document.addEventListener("click",      unlock, { once: true });
    return () => {
      document.removeEventListener("touchstart", unlock);
      document.removeEventListener("click",      unlock);
    };
  }, []);

  // Update key/tempo/instruments when style changes (unless playing)
  useEffect(() => {
    if (!playing) {
      setKey(randomKey(style));
      setTempo(randomTempo(style));
      setInstruments(new Set(STYLE_CONFIGS[style].defaultInstruments));
    }
  }, [style, playing]);

  // Advance section indicator while playing
  useEffect(() => {
    if (playing) {
      sectionRef.current = setInterval(() => {
        setSection(s => (s + 1) % 4);
      }, (60 / tempo) * 4 * 2 * 1000); // 2 bars per chord × 4 beats × tempo
    } else {
      setSection(0);
    }
    return () => { if (sectionRef.current) clearInterval(sectionRef.current); };
  }, [playing, tempo]);

  const toggleInstrument = useCallback((inst: Instrument) => {
    if (playing) return;
    setInstruments(prev => {
      const next = new Set(prev);
      if (next.has(inst)) { if (next.size > 1) next.delete(inst); }
      else next.add(inst);
      return next;
    });
  }, [playing]);

  const handlePlay = useCallback(async () => {
    if (playing) {
      engineRef.current?.stop();
      engineRef.current = null;
      setPlaying(false);
      return;
    }

    setLoading(true);
    try {
      const { AmbientToneEngine } = await import("@/lib/tone-engine");
      const engine = new AmbientToneEngine();
      const config: EngineConfig = {
        style,
        instruments: Array.from(instruments),
        key,
        tempo,
      };
      await engine.start(config);
      engineRef.current = engine;
      setPlaying(true);
    } finally {
      setLoading(false);
    }
  }, [playing, style, instruments, key, tempo]);

  const handleReroll = useCallback(() => {
    if (playing) return;
    setKey(randomKey(style));
    setTempo(randomTempo(style));
  }, [playing, style]);

  const cfg = STYLE_CONFIGS[style];

  return (
    <main className="relative min-h-screen flex flex-col items-center justify-start px-4 py-10 overflow-x-hidden">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="text-center mb-10 animate-fade-up delay-0">
        <h1 className="font-display text-5xl md:text-6xl font-light tracking-wide text-foreground leading-tight">
          Sleep Music
        </h1>
        <p className="mt-2 text-muted-foreground text-sm tracking-[0.25em] uppercase font-sans font-light">
          Generative Ambient
        </p>
      </div>

      {/* ── Breathing Orb ──────────────────────────────────────────────── */}
      <div className="relative flex items-center justify-center mb-10 animate-fade-up delay-1">
        {/* Outer pulse ring — only when playing */}
        {playing && (
          <div
            className="orb-ring absolute rounded-full"
            style={{
              width: 220,
              height: 220,
              background: `radial-gradient(circle, ${cfg.glowColor}, transparent 70%)`,
            }}
          />
        )}

        {/* Main orb */}
        <button
          onClick={handlePlay}
          disabled={loading}
          className={`relative rounded-full flex items-center justify-center cursor-pointer
            transition-all duration-700 ease-in-out focus:outline-none
            ${playing ? "orb-playing" : "orb-idle"}`}
          style={{
            width: 180,
            height: 180,
            background: `radial-gradient(circle at 38% 38%, ${cfg.orbGradient[0]}, ${cfg.orbGradient[1]})`,
            boxShadow: `0 0 60px ${cfg.glowColor}, 0 0 20px ${cfg.glowColor}`,
          }}
          aria-label={playing ? "Stop" : "Play"}
        >
          {loading ? (
            <svg className="animate-spin" width={36} height={36} viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2" strokeOpacity="0.3" />
              <path d="M12 2 a10 10 0 0 1 10 10" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : playing ? (
            // Stop icon
            <svg width={32} height={32} viewBox="0 0 24 24" fill="white" fillOpacity="0.9">
              <rect x="6" y="6" width="12" height="12" rx="1" />
            </svg>
          ) : (
            // Play icon
            <svg width={36} height={36} viewBox="0 0 24 24" fill="white" fillOpacity="0.9">
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
          )}
        </button>
      </div>

      {/* ── Section indicator (4 dots) ──────────────────────────────────── */}
      <div className="flex gap-2 mb-8 animate-fade-up delay-1">
        {SECTION_LABELS.map((label, i) => (
          <div
            key={label}
            className="flex flex-col items-center gap-1"
          >
            <div
              className="rounded-full transition-all duration-700"
              style={{
                width: playing && section === i ? 10 : 6,
                height: playing && section === i ? 10 : 6,
                background: playing && section === i
                  ? cfg.accentColor
                  : "oklch(0.30 0.05 260)",
                boxShadow: playing && section === i
                  ? `0 0 8px ${cfg.accentColor}`
                  : "none",
              }}
            />
          </div>
        ))}
      </div>

      {/* ── Info row ────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-6 mb-10 text-sm animate-fade-up delay-2">
        <span className="font-display text-lg italic text-foreground/70">
          {cfg.modeName} · {key}
        </span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground tabular-nums">
          {tempo} bpm
        </span>
        {!playing && (
          <>
            <span className="text-muted-foreground">·</span>
            <button
              onClick={handleReroll}
              className="text-xs text-muted-foreground hover:text-primary transition-colors tracking-widest uppercase"
            >
              reroll
            </button>
          </>
        )}
      </div>

      {/* ── Style selector ──────────────────────────────────────────────── */}
      <div className="w-full max-w-2xl mb-8 animate-fade-up delay-3">
        <p className="text-xs text-muted-foreground tracking-widest uppercase mb-3 text-center">
          Mood
        </p>
        <div className="grid grid-cols-5 gap-2">
          {AMBIENT_STYLES.map((s) => {
            const c = STYLE_CONFIGS[s];
            const active = s === style;
            return (
              <button
                key={s}
                onClick={() => { if (!playing) setStyle(s); }}
                disabled={playing}
                className={`
                  flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl
                  border transition-all duration-300 text-center
                  ${active
                    ? "border-primary/60 bg-primary/10"
                    : "border-border/40 bg-card/60 hover:border-border hover:bg-card"}
                  ${playing ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                `}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: c.accentColor }}
                />
                <span className={`text-xs font-sans font-medium leading-tight ${active ? "text-foreground" : "text-muted-foreground"}`}>
                  {c.name}
                </span>
                <span className="text-[10px] text-muted-foreground/60 leading-tight hidden sm:block">
                  {c.tagline.split("·")[0].trim()}
                </span>
              </button>
            );
          })}
        </div>
        {/* Tagline */}
        <p className="mt-3 text-center text-xs text-muted-foreground/70 italic">
          {cfg.description}
        </p>
      </div>

      {/* ── Instrument toggles ───────────────────────────────────────────── */}
      <div className="w-full max-w-2xl animate-fade-up delay-4">
        <p className="text-xs text-muted-foreground tracking-widest uppercase mb-3 text-center">
          Instruments
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {cfg.availableInstruments.map((inst) => {
            const active = instruments.has(inst);
            return (
              <button
                key={inst}
                onClick={() => toggleInstrument(inst)}
                disabled={playing}
                className={`
                  px-4 py-2 rounded-full border text-sm font-sans font-medium
                  transition-all duration-200
                  ${active
                    ? "border-primary/60 bg-primary/15 text-primary"
                    : "border-border/40 bg-card/50 text-muted-foreground hover:border-border"}
                  ${playing ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                `}
              >
                {INSTRUMENT_LABELS[inst]}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <p className="mt-16 text-xs text-muted-foreground/40 tracking-widest text-center animate-fade-up delay-5">
        Generative · Infinite · Never the same twice
      </p>
    </main>
  );
}
