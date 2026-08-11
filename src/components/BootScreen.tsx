import { useEffect, useState } from "react";

const LINES = [
  "> initializing MATRIX kernel...",
  "> loading local brain... [ OK ]",
  "> mounting vault (raw / wiki / outputs)...",
  "> indexing wikilinks → graph",
  "> wiring voice loop (STT + TTS)",
  "> probing ollama @ localhost:11434...",
  "> skills online: metrics · inbox · trends · plan · vault",
  "> boot complete. welcome back.",
];

export function BootScreen({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step >= LINES.length) {
      const t = setTimeout(onDone, 450);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((s) => s + 1), 180 + Math.random() * 180);
    return () => clearTimeout(t);
  }, [step, onDone]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[color:var(--bg)] scanlines">
      <div className="mb-8 text-center">
        <div className="font-mono text-5xl font-bold tracking-[0.3em] text-[color:var(--accent)] glow flicker">
          M A T R I X
        </div>
        <div className="mt-2 text-[11px] uppercase tracking-[0.5em] text-[color:var(--fg-dim)]">
          agentic os · local · private
        </div>
      </div>
      <div className="w-full max-w-xl space-y-1 px-8 font-mono text-[12px] text-[color:var(--accent)]">
        {LINES.slice(0, step).map((l, i) => (
          <div key={i} className="typein">
            <span className="text-[color:var(--fg-dim)]">[0x{String(i).padStart(2, "0")}] </span>
            {l}
          </div>
        ))}
        {step < LINES.length && <div className="caret" />}
      </div>
    </div>
  );
}
