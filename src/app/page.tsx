"use client";

import dynamic from "next/dynamic";

// Load SleepMusicGenerator client-side only — Tone.js requires the Web Audio API
const SleepMusicGenerator = dynamic(
  () => import("@/components/SleepMusicGenerator"),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen flex items-center justify-center">
        <p className="font-display text-2xl text-primary animate-pulse italic">
          Tuning the cosmos…
        </p>
      </div>
    ),
  }
);

export default function Home() {
  return <SleepMusicGenerator />;
}
