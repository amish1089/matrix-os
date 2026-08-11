import { useEffect, useRef, useState } from "react";
import { sttSupported, ttsSupported } from "../engine/voice";

interface Props {
  ptt: boolean;
  transcript: string;
  speaking: boolean;
}

export function AudioIOPanel({ ptt, transcript, speaking }: Props) {
  const [level, setLevel] = useState(0);
  const rafRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!ptt) {
      setLevel(0);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        src.connect(an);
        analyserRef.current = an;
        const buf = new Uint8Array(an.frequencyBinCount);
        const tick = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i];
          setLevel(sum / buf.length / 255);
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      })
      .catch(() => {
        setLevel(0);
      });
    return () => {
      cancelled = true;
    };
  }, [ptt]);

  const bars = 32;
  const barArr = Array.from({ length: bars }, (_, i) => {
    if (!ptt) return 0.08;
    const wave = Math.sin((i / bars) * Math.PI * 2 + Date.now() / 200) * 0.15;
    return Math.max(0.05, level * (0.5 + Math.random() * 0.5) + wave + 0.08);
  });

  return (
    <div className="bracket bg-[rgba(10,15,20,0.6)] p-3 backdrop-blur-sm">
      <span className="corner-bl" />
      <span className="corner-br" />
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${ptt ? "bg-[color:var(--danger)] live-dot" : "bg-[color:var(--fg-dim)]"}`}
          />
          <span className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--accent)]">audio i/o</span>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-[color:var(--fg-dim)]">
          <span>
            STT: <span className={sttSupported() ? "text-[color:var(--accent)]" : "text-[color:var(--warn)]"}>{sttSupported() ? "ON" : "OFF"}</span>
          </span>
          <span>
            TTS: <span className={ttsSupported() ? "text-[color:var(--accent)]" : "text-[color:var(--warn)]"}>{ttsSupported() ? "ON" : "OFF"}</span>
          </span>
          <span>
            OUT: <span className={speaking ? "text-[color:var(--accent-2)]" : "text-[color:var(--fg-dim)]"}>{speaking ? "TALKING" : "IDLE"}</span>
          </span>
        </div>
      </div>

      {/* waveform */}
      <div className="flex h-12 items-center justify-between gap-[2px] border border-[rgba(0,255,156,0.1)] bg-[rgba(0,0,0,0.3)] px-2">
        {barArr.map((h, i) => (
          <div
            key={i}
            className="w-[4px] rounded-sm transition-[height] duration-75"
            style={{
              height: `${Math.min(100, h * 100)}%`,
              background: ptt
                ? `linear-gradient(to top, var(--danger), var(--warn))`
                : speaking
                ? `linear-gradient(to top, var(--accent-2), var(--accent))`
                : `linear-gradient(to top, rgba(0,255,156,0.2), rgba(0,255,156,0.4))`,
              boxShadow: ptt ? "0 0 4px var(--danger)" : speaking ? "0 0 4px var(--accent)" : "none",
            }}
          />
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2 text-[11px]">
        <kbd className="inline-flex items-center gap-1 border border-[rgba(0,255,156,0.3)] bg-[rgba(0,255,156,0.06)] px-2 py-0.5 font-mono text-[10px] uppercase text-[color:var(--accent)]">
          hold SPACE
        </kbd>
        <span className="text-[color:var(--fg-dim)]">push to talk</span>
        {transcript && (
          <span className="ml-auto truncate text-[color:var(--fg)]">
            <span className="text-[color:var(--fg-dim)]">» </span>
            {transcript}
          </span>
        )}
      </div>
    </div>
  );
}
