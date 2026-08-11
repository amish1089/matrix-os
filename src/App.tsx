import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { ask, checkModel, getActiveModel, setActiveModel, OLLAMA_MODELS, clearHistory } from "./engine/brain";
import { voice, sttSupported } from "./engine/voice";
import { vault } from "./engine/vault";
import type { Turn } from "./engine/types";

import { BootScreen } from "./components/BootScreen";
import { SystemVitals } from "./components/SystemVitals";
import { SchedulePanel } from "./components/SchedulePanel";
import { AudioIOPanel } from "./components/AudioIOPanel";
import { GraphPanel } from "./components/GraphPanel";
import { VaultPanel } from "./components/VaultPanel";
import { CommandDeck } from "./components/CommandDeck";
import { SkillBar } from "./components/SkillBar";
import { NoteReader } from "./components/NoteReader";

// ---- stable session ID (generated once, never re-renders) ----------------
const SESSION_ID = Math.random().toString(36).slice(2, 10).toUpperCase();

// ---- Error Boundary -------------------------------------------------------
interface EBState { error: Error | null }
class ErrorBoundary extends Component<{ children: ReactNode }, EBState> {
  state: EBState = { error: null };
  static getDerivedStateFromError(error: Error): EBState { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-[color:var(--bg)] p-8 text-center">
          <div className="text-[color:var(--danger)] text-lg font-bold mb-2 glow">KERNEL PANIC</div>
          <pre className="text-[11px] text-[color:var(--warn)] max-w-xl overflow-auto mb-4 text-left border border-[rgba(255,85,119,0.3)] p-3">
            {this.state.error.message}
          </pre>
          <button
            onClick={() => { this.setState({ error: null }); window.location.reload(); }}
            className="border border-[color:var(--accent)] px-4 py-1.5 text-[11px] uppercase tracking-widest text-[color:var(--accent)] hover:bg-[rgba(0,255,156,0.1)]"
          >
            reboot
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---- Model selector -------------------------------------------------------
function ModelSelector({ ollamaUp }: { ollamaUp: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(getActiveModel());
  const ref = useRef<HTMLDivElement | null>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const select = (m: typeof OLLAMA_MODELS[number]) => {
    setActiveModel(m);
    setActive(m);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 border px-2 py-1 text-[10px] uppercase tracking-widest transition ${
          ollamaUp
            ? "border-[rgba(0,255,156,0.3)] text-[color:var(--accent)] hover:bg-[rgba(0,255,156,0.08)]"
            : "border-[rgba(255,184,107,0.3)] text-[color:var(--warn)]"
        }`}
        title="select model"
      >
        <span className={`h-1.5 w-1.5 rounded-full ${ollamaUp ? "bg-[color:var(--accent)]" : "bg-[color:var(--warn)]"}`} />
        <span className="max-w-[100px] truncate">{active}</span>
        <span className="text-[8px]">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 min-w-[160px] border border-[rgba(0,255,156,0.25)] bg-[rgba(5,7,10,0.97)] shadow-lg">
          {OLLAMA_MODELS.map((m) => (
            <button
              key={m}
              onClick={() => select(m)}
              className={`block w-full px-3 py-1.5 text-left text-[11px] transition hover:bg-[rgba(0,255,156,0.08)] ${
                m === active
                  ? "text-[color:var(--accent)] border-l-2 border-[color:var(--accent)]"
                  : "text-[color:var(--fg-dim)] border-l-2 border-transparent"
              }`}
            >
              {m}
            </button>
          ))}
          <div className="border-t border-[rgba(0,255,156,0.1)] px-3 py-1">
            <button
              onClick={() => { clearHistory(); setOpen(false); }}
              className="text-[10px] text-[color:var(--fg-dim)] hover:text-[color:var(--warn)] uppercase tracking-widest"
            >
              clear history
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- STT browser warning --------------------------------------------------
function SttWarning() {
  const [dismissed, setDismissed] = useState(false);
  if (sttSupported() || dismissed) return null;
  return (
    <div className="flex items-center gap-2 border border-[rgba(255,184,107,0.4)] bg-[rgba(255,184,107,0.08)] px-3 py-1 text-[10px] text-[color:var(--warn)]">
      <span>⚠ voice STT not supported in this browser — use Chrome or Edge for push-to-talk</span>
      <button onClick={() => setDismissed(true)} className="ml-auto text-[color:var(--fg-dim)] hover:text-[color:var(--fg)]">×</button>
    </div>
  );
}

// ---- Main App -------------------------------------------------------------
function uid() { return Math.random().toString(36).slice(2, 10); }

export default function App() {
  const [booted, setBooted] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [activeSkill, setActiveSkill] = useState<string | null>(null);
  const [ptt, setPtt] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [ollamaUp, setOllamaUp] = useState(false);
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [voiceDraft, setVoiceDraft] = useState("");
  const pttRef = useRef(false);

  // Probe ollama on mount + every 8s
  useEffect(() => {
    let cancelled = false;
    const probe = async () => {
      if (cancelled) return;
      const up = await checkModel();
      if (!cancelled) setOllamaUp(up);
    };
    probe();
    const id = setInterval(probe, 8000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  // STT listener
  useEffect(() => {
    const off = voice.subscribe((text, isFinal) => {
      setTranscript(text);
      if (!isFinal) setVoiceDraft(text);
      if (isFinal && pttRef.current) setVoiceDraft(text);
    });
    return off;
  }, []);

  // Speaking detection
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const id = setInterval(() => setSpeaking(window.speechSynthesis.speaking), 200);
    return () => clearInterval(id);
  }, []);

  // Spacebar push-to-talk
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (pttRef.current) return;
      e.preventDefault();
      pttRef.current = true;
      setPtt(true);
      setTranscript("");
      setVoiceDraft("");
      voice.stopSpeaking();
      voice.start();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      if (!pttRef.current) return;
      e.preventDefault();
      pttRef.current = false;
      setPtt(false);
      voice.stop().then((finalText) => {
        const text = (finalText || transcript || voiceDraft).trim();
        if (text) runTurn(text);
        setTimeout(() => setTranscript(""), 1500);
      });
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transcript, voiceDraft]);

  async function runTurn(input: string) {
    setBusy(true);
    setStreamingText("");
    const userTurn: Turn = { id: uid(), role: "user", text: input, ts: Date.now() };
    setTurns((t) => [...t, userTurn]);
    try {
      const r = await ask(input, (token) => {
        setStreamingText((prev) => prev + token);
      });
      setActiveSkill(r.skill?.id ?? null);
      const reply: Turn = {
        id: uid(),
        role: "matrix",
        text: r.text,
        skill: r.skill?.id,
        ts: Date.now(),
        filesWritten: r.filesWritten,
      };
      setTurns((t) => [...t, reply]);
      setStreamingText("");
      voice.speak(r.text);
      if (r.skill) setTimeout(() => setActiveSkill(null), 3500);
    } catch (err: any) {
      setStreamingText("");
      setTurns((t) => [
        ...t,
        { id: uid(), role: "system", text: `error: ${err?.message ?? "unknown"}`, ts: Date.now() },
      ]);
    } finally {
      setBusy(false);
      setVoiceDraft("");
    }
  }

  const openNote = (id: string) => {
    if (vault.get(id)) setOpenNoteId(id);
  };

  const openByTitle = (title: string) => {
    const f = vault.getByTitle(title);
    if (f) setOpenNoteId(f.id);
  };

  if (!booted) return <BootScreen onDone={() => setBooted(true)} />;

  const openFile = openNoteId ? vault.get(openNoteId) : null;

  return (
    <ErrorBoundary>
      <div className="scanlines matrix-grid relative flex h-screen w-screen flex-col overflow-hidden bg-[color:var(--bg)] text-[color:var(--fg)]">
        {/* STT browser warning */}
        <SttWarning />

        {/* Top chrome */}
        <header className="flex items-center justify-between border-b border-[rgba(0,255,156,0.15)] bg-[rgba(5,7,10,0.7)] px-4 py-2 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex h-6 w-6 items-center justify-center border border-[color:var(--accent)] bg-[rgba(0,255,156,0.08)] text-[color:var(--accent)]">
              <span className="text-[10px] font-bold">M</span>
            </div>
            <div>
              <div className="text-[13px] font-bold tracking-[0.25em] text-[color:var(--accent)] glow">
                MATRIX
              </div>
              <div className="text-[9px] uppercase tracking-[0.3em] text-[color:var(--fg-dim)]">
                agentic os · v1.0 · local mode
              </div>
            </div>
          </div>
          <div className="hidden items-center gap-4 md:flex">
            <SkillBar active={activeSkill} />
          </div>
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest">
            <ModelSelector ollamaUp={ollamaUp} />
            <button
              onClick={() => vault.downloadMarkdown()}
              className="hidden md:block border border-[rgba(0,255,156,0.2)] px-2 py-1 text-[9px] text-[color:var(--fg-dim)] hover:text-[color:var(--accent)] hover:border-[rgba(0,255,156,0.4)] transition"
              title="export vault"
            >
              ↓ export
            </button>
            <span className="text-[color:var(--fg-dim)]">session</span>
            <span className="font-mono text-[color:var(--accent-2)] glow-cyan">{SESSION_ID}</span>
          </div>
        </header>

        {/* Main grid */}
        <main className="grid flex-1 grid-cols-12 gap-2 overflow-hidden p-2">
          {/* Left column */}
          <section className="col-span-12 flex flex-col gap-2 md:col-span-3 overflow-y-auto">
            <SystemVitals ollamaUp={ollamaUp} />
            <SchedulePanel />
            <div className="hidden md:block">
              <GraphPanel onOpen={openNote} />
            </div>
          </section>

          {/* Center: Command Deck */}
          <section className="col-span-12 flex min-h-0 flex-col gap-2 md:col-span-6">
            <div className="min-h-0 flex-1">
              <CommandDeck
                turns={turns}
                busy={busy}
                activeSkill={activeSkill}
                onSubmit={runTurn}
                draftFromVoice={voiceDraft}
                streamingText={streamingText}
              />
            </div>
            <AudioIOPanel ptt={ptt} transcript={transcript} speaking={speaking} />
          </section>

          {/* Right column: vault */}
          <section className="col-span-12 min-h-0 md:col-span-3">
            <VaultPanel onOpen={openNote} selectedId={openNoteId} />
          </section>
        </main>

        {/* Bottom chrome */}
        <footer className="flex items-center justify-between border-t border-[rgba(0,255,156,0.15)] bg-[rgba(5,7,10,0.7)] px-4 py-1 text-[10px] text-[color:var(--fg-dim)] backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className={`h-1.5 w-1.5 rounded-full ${ollamaUp ? "bg-[color:var(--accent)]" : "bg-[color:var(--warn)]"}`} />
              {ollamaUp ? `${getActiveModel()} · ollama connected` : "ollama offline · using local router"}
            </span>
            <span className="hidden md:inline">·</span>
            <span className="hidden md:inline">vault: {vault.all().length} notes</span>
          </div>
          <div className="flex items-center gap-3">
            <span>100% private · no audio leaves this device</span>
            <kbd className="border border-[rgba(0,255,156,0.2)] bg-[rgba(0,255,156,0.05)] px-1.5 text-[9px] text-[color:var(--accent)]">
              SPACE
            </kbd>
            <span className="text-[color:var(--fg-dim)]">ptt</span>
          </div>
        </footer>

        {openFile && (
          <NoteReader
            file={openFile}
            onClose={() => setOpenNoteId(null)}
            onOpenTitle={openByTitle}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
