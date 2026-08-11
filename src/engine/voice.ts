type STTListener = (text: string, isFinal: boolean) => void;

interface SRConstructor {
  new (): any;
}

function getSR(): any {
  const w = window as any;
  const Ctor: SRConstructor | undefined = w.SpeechRecognition || w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function sttSupported(): boolean {
  const w = window as any;
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export class Voice {
  private recognition: any = null;
  private listening = false;
  private listeners = new Set<STTListener>();
  constructor() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      // Warm up voices (some browsers load them async)
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }

  subscribe(fn: STTListener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(text: string, isFinal: boolean) {
    this.listeners.forEach((fn) => fn(text, isFinal));
  }

  start() {
    if (!sttSupported()) {
      this.emit("[STT not supported in this browser]", true);
      return;
    }
    if (this.listening) return;

    try {
      const rec = getSR();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = (e: any) => {
        let interim = "";
        let final = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) final += t;
          else interim += t;
        }
        if (final) this.emit(final.trim(), true);
        else if (interim) this.emit(interim.trim(), false);
      };
      rec.onerror = () => {
        this.listening = false;
      };
      rec.onend = () => {
        this.listening = false;
      };

      rec.start();
      this.recognition = rec;
      this.listening = true;
    } catch {
      this.listening = false;
    }
  }

  stop(): Promise<string | null> {
    return new Promise((resolve) => {
      if (!this.recognition || !this.listening) {
        resolve(null);
        return;
      }
      let lastFinal: string | null = null;
      const off = this.subscribe((text, isFinal) => {
        if (isFinal) lastFinal = text;
      });
      try {
        this.recognition.stop();
      } catch {}
      setTimeout(() => {
        off();
        this.listening = false;
        resolve(lastFinal);
      }, 350);
    });
  }

  isListening() {
    return this.listening;
  }

  speak(text: string) {
    if (!ttsSupported()) return;
    try {
      window.speechSynthesis.cancel();
      // Strip markdown for speech
      const clean = text
        .replace(/```[\s\S]*?```/g, "")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\[\[([^\]]+)\]\]/g, "$1")
        .replace(/[#*_>~]/g, "")
        .replace(/\n+/g, ". ")
        .slice(0, 500);

      const u = new SpeechSynthesisUtterance(clean);
      u.rate = 1.05;
      u.pitch = 0.95;
      u.volume = 1;

      // Try to pick a deep, crisp voice
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /english.*google|samantha|daniel|alex|karen/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith("en")) ||
        voices[0];
      if (preferred) u.voice = preferred;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  stopSpeaking() {
    if (ttsSupported()) window.speechSynthesis.cancel();
  }
}

export const voice = new Voice();
