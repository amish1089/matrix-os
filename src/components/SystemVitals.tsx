import { useEffect, useState } from "react";
import type { Vitals } from "../engine/types";
import { vault } from "../engine/vault";
import { getActiveModel } from "../engine/brain";
import { eventBus } from "../engine/events";

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function Bar({ label, value, accent = "#00ff9c" }: { label: string; value: number; accent?: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 text-[10px] uppercase tracking-widest text-[color:var(--fg-dim)]">{label}</span>
      <div className="relative h-2 flex-1 overflow-hidden bg-[rgba(0,255,156,0.06)]">
        <div
          className="h-full transition-[width] duration-500 ease-out"
          style={{
            width: `${Math.min(100, Math.max(0, value))}%`,
            background: `linear-gradient(90deg, ${accent}, ${accent}aa)`,
            boxShadow: `0 0 8px ${accent}88`,
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,transparent_0,rgba(0,0,0,0.4)_50%,transparent_100%)] bg-[length:8px_100%]" />
      </div>
      <span className="w-10 text-right font-mono text-[10px] text-[color:var(--accent)]">{Math.round(value)}%</span>
    </div>
  );
}

export function SystemVitals({ ollamaUp }: { ollamaUp: boolean }) {
  const now = useClock();
  const [v, setV] = useState<Vitals>({
    cpu: 12,
    mem: 34,
    net: 8,
    vault: 0,
    tokens: 0,
    uptime: 0,
  });

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      setV((prev) => ({
        cpu: Math.max(5, Math.min(95, prev.cpu + (Math.random() - 0.5) * 14)),
        mem: Math.max(20, Math.min(85, prev.mem + (Math.random() - 0.5) * 6)),
        net: Math.max(0, Math.min(100, prev.net + (Math.random() - 0.5) * 20)),
        vault: vault.all().length,
        tokens: prev.tokens + Math.floor(Math.random() * 4),
        uptime: Math.floor((Date.now() - start) / 1000),
      }));
    }, 1200);
    
    // React to vault changes
    const unsub = eventBus.on("vault:changed", () => {
      setV((prev) => ({ ...prev, vault: vault.all().length }));
    });
    
    return () => {
      clearInterval(id);
      unsub();
    };
  }, []);

  const time = now.toTimeString().slice(0, 8);
  const date = now.toISOString().slice(0, 10);
  const up = `${String(Math.floor(v.uptime / 3600)).padStart(2, "0")}:${String(Math.floor((v.uptime % 3600) / 60)).padStart(2, "0")}:${String(v.uptime % 60).padStart(2, "0")}`;

  return (
    <div className="bracket bg-[rgba(10,15,20,0.6)] p-3 backdrop-blur-sm">
      <span className="corner-bl" />
      <span className="corner-br" />
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[color:var(--accent)] live-dot" />
          <span className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--accent)]">system vitals</span>
        </div>
        <span className="font-mono text-[10px] text-[color:var(--fg-dim)]">UP {up}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        <Bar label="cpu" value={v.cpu} accent="#00ff9c" />
        <Bar label="mem" value={v.mem} accent="#7afcff" />
        <Bar label="net" value={v.net} accent="#c792ea" />
        <Bar label="io" value={Math.min(100, v.vault * 8)} accent="#ffb86b" />
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1 border-t border-[rgba(0,255,156,0.12)] pt-2 text-[10px]">
        <div>
          <div className="text-[color:var(--fg-dim)]">VAULT</div>
          <div className="text-[color:var(--accent)]">{v.vault} FILES</div>
        </div>
        <div>
          <div className="text-[color:var(--fg-dim)]">MODEL</div>
          <div className={ollamaUp ? "text-[color:var(--accent)] truncate text-[9px]" : "text-[color:var(--warn)]"}>
            {ollamaUp ? getActiveModel() : "OFFLINE"}
          </div>
        </div>
        <div>
          <div className="text-[color:var(--fg-dim)]">UTC</div>
          <div className="font-mono text-[color:var(--accent-2)]">
            {date} {time}
          </div>
        </div>
      </div>
    </div>
  );
}
