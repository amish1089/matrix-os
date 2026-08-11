import { useEffect, useMemo, useRef, useState } from "react";
import { vault } from "../engine/vault";
import type { ScheduleItem } from "../engine/types";

const KEY = "matrix.schedule.v1";

function load(): ScheduleItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const plan = vault.getByTitle("Top 3");
  if (!plan) return [];
  const items = plan.content
    .split("\n")
    .map((l) => l.replace(/^\d+\.\s*/, "").trim())
    .filter((l) => l && !l.startsWith("#") && !l.startsWith(">"));
  return items.slice(0, 3).map((text, i) => ({
    id: `p${i}`,
    text,
    done: false,
    ts: Date.now(),
  }));
}

function save(items: ScheduleItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function SchedulePanel() {
  const [items, setItems] = useState<ScheduleItem[]>(() => load());
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const off = vault.subscribe(() => {
      const plan = vault.getByTitle("Top 3");
      if (plan) {
        const lines = plan.content
          .split("\n")
          .map((l) => l.replace(/^\d+\.\s*/, "").trim())
          .filter((l) => l && !l.startsWith("#") && !l.startsWith(">"))
          .slice(0, 3);
        setItems((prev) => {
          const map = new Map(prev.map((i) => [i.text, i]));
          const next = lines.map((t, i) => ({
            id: map.get(t)?.id ?? `p${i}-${Date.now()}`,
            text: t,
            done: map.get(t)?.done ?? false,
            ts: Date.now(),
          }));
          return next;
        });
      }
    });
    return () => { off(); };
  }, []);

  useEffect(() => { save(items); }, [items]);

  // Focus input when add mode opens
  useEffect(() => {
    if (adding && inputRef.current) inputRef.current.focus();
  }, [adding]);

  const toggle = (id: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));

  const removeItem = (id: string) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  const commitAdd = () => {
    const text = newText.trim();
    if (text && items.length < 5) {
      setItems((prev) => [
        ...prev,
        { id: `p${Date.now()}`, text, done: false, ts: Date.now() },
      ]);
    }
    setNewText("");
    setAdding(false);
  };

  const progress = useMemo(() => {
    if (!items.length) return 0;
    return (items.filter((i) => i.done).length / items.length) * 100;
  }, [items]);

  return (
    <div className="bracket bg-[rgba(10,15,20,0.6)] p-3 backdrop-blur-sm">
      <span className="corner-bl" />
      <span className="corner-br" />
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--accent-2)]">today's top 3</span>
        {!adding && items.length < 5 && (
          <button
            onClick={() => setAdding(true)}
            className="text-[10px] uppercase tracking-widest text-[color:var(--accent)] hover:text-[color:var(--accent-2)]"
          >
            [+ add]
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        {items.length === 0 && !adding && (
          <div className="text-[11px] text-[color:var(--fg-dim)]">
            say <span className="text-[color:var(--accent)]">plan</span> to generate.
          </div>
        )}

        {items.map((it) => (
          <div key={it.id} className="group flex items-start gap-1">
            <button
              onClick={() => toggle(it.id)}
              className="flex flex-1 items-start gap-2 text-left text-[11px] leading-tight hover:bg-[rgba(0,255,156,0.04)] py-0.5"
            >
              <span
                className={`mt-[3px] inline-flex h-3 w-3 flex-none items-center justify-center border ${
                  it.done
                    ? "border-[color:var(--accent)] bg-[color:var(--accent)]"
                    : "border-[color:var(--fg-dim)]"
                }`}
              >
                {it.done && <span className="text-[8px] text-black">✓</span>}
              </span>
              <span
                className={it.done ? "text-[color:var(--fg-dim)] line-through" : "text-[color:var(--fg)]"}
              >
                {it.text}
              </span>
            </button>
            <button
              onClick={() => removeItem(it.id)}
              className="mt-[3px] flex-none opacity-0 group-hover:opacity-100 text-[color:var(--danger)] text-[10px] px-1 hover:text-[color:var(--danger)]"
              title="remove"
            >
              ×
            </button>
          </div>
        ))}

        {/* Inline add input */}
        {adding && (
          <div className="flex items-center gap-1 mt-1">
            <span className="text-[color:var(--accent)] text-[10px]">›</span>
            <input
              ref={inputRef}
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitAdd();
                if (e.key === "Escape") { setAdding(false); setNewText(""); }
              }}
              placeholder="new priority…"
              className="flex-1 bg-transparent border-b border-[rgba(0,255,156,0.3)] text-[11px] text-[color:var(--fg)] outline-none placeholder-[color:var(--fg-dim)] py-0.5"
            />
            <button
              onClick={commitAdd}
              className="text-[color:var(--accent)] text-[10px] px-1 hover:text-[color:var(--accent-2)]"
            >
              ✓
            </button>
            <button
              onClick={() => { setAdding(false); setNewText(""); }}
              className="text-[color:var(--danger)] text-[10px] px-1"
            >
              ×
            </button>
          </div>
        )}
      </div>

      <div className="mt-2 h-1 bg-[rgba(0,255,156,0.08)]">
        <div
          className="h-full bg-[color:var(--accent)] transition-[width] duration-500"
          style={{ width: `${progress}%`, boxShadow: "0 0 6px var(--accent)" }}
        />
      </div>
      <div className="mt-1 text-right text-[10px] text-[color:var(--fg-dim)]">
        {items.filter((i) => i.done).length}/{items.length} done
      </div>
    </div>
  );
}
