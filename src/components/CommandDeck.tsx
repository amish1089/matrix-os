import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Turn } from "../engine/types";

interface Props {
  turns: Turn[];
  busy: boolean;
  activeSkill: string | null;
  onSubmit: (text: string) => void;
  draftFromVoice: string;
  /** Live streaming token accumulator — shown while busy */
  streamingText?: string;
}

const EXAMPLES = [
  "inbox",
  "metrics",
  "trends",
  "plan: ship the HUD, test voice, write 3 notes",
  "vault: remember to call the dentist tomorrow",
  "help",
];

export function CommandDeck({
  turns,
  busy,
  activeSkill,
  onSubmit,
  draftFromVoice,
  streamingText = "",
}: Props) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto-scroll on new turns or streaming tokens
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, busy, streamingText]);

  useEffect(() => {
    if (draftFromVoice) setInput(draftFromVoice);
  }, [draftFromVoice]);

  useEffect(() => {
    if (inputRef.current && document.activeElement === document.body) {
      inputRef.current.focus();
    }
  }, []);

  const submit = () => {
    const t = input.trim();
    if (!t || busy) return;
    onSubmit(t);
    setInput("");
  };

  return (
    <div className="bracket flex h-full flex-col bg-[rgba(10,15,20,0.6)] backdrop-blur-sm">
      <span className="corner-bl" />
      <span className="corner-br" />
      <div className="flex items-center justify-between border-b border-[rgba(0,255,156,0.12)] px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--accent)]">command deck</span>
          {activeSkill && (
            <span className="border border-[rgba(0,255,156,0.4)] bg-[rgba(0,255,156,0.08)] px-2 py-0.5 text-[9px] uppercase tracking-widest text-[color:var(--accent)]">
              {activeSkill}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-[10px] text-[color:var(--fg-dim)]">
          {busy ? (
            <>
              <span className="h-2 w-2 rounded-full bg-[color:var(--accent-2)] live-dot" />
              <span>{streamingText ? "STREAMING" : "THINKING"}</span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-[color:var(--accent)]" />
              <span>READY</span>
            </>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3">
        {turns.length === 0 && !busy && (
          <div className="text-[11px] text-[color:var(--fg-dim)]">
            <div className="mb-3 text-[color:var(--accent)] glow flicker">
              ▍ MATRIX ONLINE // type or hold SPACE to speak
            </div>
            <div className="mb-2 text-[color:var(--fg)]">try:</div>
            <div className="grid grid-cols-1 gap-1">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => onSubmit(ex)}
                  className="border border-[rgba(0,255,156,0.15)] bg-[rgba(0,0,0,0.2)] px-2 py-1 text-left text-[11px] text-[color:var(--fg)] hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]"
                >
                  <span className="text-[color:var(--fg-dim)]">&gt; </span>
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((t) => (
          <TurnView key={t.id} turn={t} />
        ))}

        {/* Live streaming bubble */}
        {busy && (
          <div className="mb-4 typein">
            <div className="flex items-center gap-2 text-[10px] text-[color:var(--fg-dim)]">
              <span className="text-[color:var(--accent)]">MATRIX</span>
              {activeSkill && (
                <span className="border border-[rgba(0,255,156,0.4)] bg-[rgba(0,255,156,0.06)] px-1.5 text-[9px] uppercase tracking-widest text-[color:var(--accent)]">
                  {activeSkill}
                </span>
              )}
              <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--accent-2)] live-dot" />
            </div>
            {streamingText ? (
              <div className="vault-md mt-1 text-[12px] leading-relaxed text-[color:var(--fg)]">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingText}</ReactMarkdown>
                <span className="caret" />
              </div>
            ) : (
              <div className="mt-1 text-[11px] text-[color:var(--fg-dim)]">
                <span className="text-[color:var(--accent)]">&gt;</span> matrix<span className="caret" />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-[rgba(0,255,156,0.12)] p-2">
        <div className="flex items-center gap-2">
          <span className="text-[color:var(--accent)] font-bold">&gt;</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="ask matrix… (inbox · metrics · trends · plan · vault: …)"
            className="flex-1 bg-transparent font-mono text-[12px] text-[color:var(--fg)] outline-none placeholder-[color:var(--fg-dim)]"
          />
          <button
            onClick={submit}
            disabled={busy || !input.trim()}
            className="border border-[color:var(--accent)] bg-[rgba(0,255,156,0.08)] px-3 py-1 text-[10px] uppercase tracking-widest text-[color:var(--accent)] transition hover:bg-[rgba(0,255,156,0.2)] disabled:opacity-30"
          >
            send
          </button>
        </div>
      </div>
    </div>
  );
}

function TurnView({ turn }: { turn: Turn }) {
  if (turn.role === "user") {
    return (
      <div className="mb-3 typein">
        <div className="text-[10px] text-[color:var(--fg-dim)]">
          <span className="text-[color:var(--accent-2)]">YOU</span> ·{" "}
          {new Date(turn.ts).toLocaleTimeString()}
        </div>
        <div className="mt-1 text-[12px] text-[color:var(--fg)]">
          <span className="text-[color:var(--accent)]">&gt; </span>
          {turn.text}
        </div>
      </div>
    );
  }
  if (turn.role === "system") {
    return (
      <div className="mb-2 typein text-[10px] text-[color:var(--fg-dim)]">
        [system] {turn.text}
      </div>
    );
  }
  return (
    <div className="mb-4 typein">
      <div className="flex items-center gap-2 text-[10px] text-[color:var(--fg-dim)]">
        <span className="text-[color:var(--accent)]">MATRIX</span>
        {turn.skill && (
          <span className="border border-[rgba(0,255,156,0.4)] bg-[rgba(0,255,156,0.06)] px-1.5 text-[9px] uppercase tracking-widest text-[color:var(--accent)]">
            {turn.skill}
          </span>
        )}
        <span>· {new Date(turn.ts).toLocaleTimeString()}</span>
      </div>
      <div className="vault-md mt-1 text-[12px] leading-relaxed text-[color:var(--fg)]">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{turn.text}</ReactMarkdown>
      </div>
      {turn.filesWritten && turn.filesWritten.length > 0 && (
        <div className="mt-1 text-[10px] text-[color:var(--violet)]">
          wrote: {turn.filesWritten.map((p) => `\`${p}\``).join(", ")}
        </div>
      )}
    </div>
  );
}
