import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EliasAvatar } from './EliasAvatar';
import { askElias, isEmergency, type ChatMessage } from './assistantService';
import type { EliasMood } from './eliasScene';
import { ELIAS_ASK_EVENT } from './bridge';
import './assistant.css';

const SUGGESTIONS = ['How do I log back pain?', 'How do follow-ups work?', 'Help me prepare for my doctor'];

const WELCOME: ChatMessage = {
  role: 'assistant',
  text: 'Hi, I’m Élias. I help you record what your body tells you and prepare for your appointments. I don’t diagnose — I take good notes.',
};

/** Élias lives in the bottom-right corner: a 3D bust that opens a chat panel. */
export function AssistantWidget({ defaultOpen = false }: { defaultOpen?: boolean } = {}) {
  const [open, setOpen] = useState(defaultOpen);
  const [greeting, setGreeting] = useState(!defaultOpen);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [mood, setMood] = useState<EliasMood>('idle');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setGreeting(false), 9000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const sendRef = useRef<(text: string) => void>(() => {});
  useEffect(() => {
    const onAsk = (e: Event) => {
      const q = (e as CustomEvent<string>).detail;
      setOpen(true);
      setGreeting(false);
      if (q) sendRef.current(q);
    };
    window.addEventListener(ELIAS_ASK_EVENT, onAsk);
    return () => window.removeEventListener(ELIAS_ASK_EVENT, onAsk);
  }, []);

  useEffect(() => {
    if (busy) return;
    if (input.trim()) setMood('listening');
    else setMood((m) => (m === 'listening' ? 'idle' : m));
  }, [input, busy]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next = [...messages, { role: 'user' as const, text: q }];
    setMessages(next);
    setInput('');
    setBusy(true);
    setMood(isEmergency(q) ? 'speaking' : 'noting');
    const reply = await askElias(next);
    setMessages((m) => [...m, reply]);
    setBusy(false);
    setMood('speaking');
    setTimeout(() => setMood('idle'), 2600);
  }

  sendRef.current = (text: string) => void send(text);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  const toggle = () => {
    setOpen((o) => !o);
    setGreeting(false);
  };

  return (
    <div className={`elias ${open ? 'is-open' : ''}`}>
      {open && (
        <section className="elias-panel" role="dialog" aria-label="Élias, your health companion">
          <header className="elias-panel__head">
            <div>
              <h2>Élias</h2>
              <p>Health companion · not a doctor</p>
            </div>
            <button className="elias-icon-btn" onClick={() => setOpen(false)} aria-label="Close">
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </header>

          <div className="elias-panel__list" ref={listRef} aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`elias-msg elias-msg--${m.role} ${m.kind === 'emergency' ? 'elias-msg--emergency' : ''}`}>
                <p>{m.text}</p>
                {m.links?.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a>
                ))}
              </div>
            ))}
            {busy && (
              <div className="elias-msg elias-msg--assistant elias-msg--typing" aria-label="Élias is writing">
                <span /><span /><span />
              </div>
            )}
            {messages.length === 1 && !busy && (
              <div className="elias-suggest">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => void send(s)}>{s}</button>
                ))}
              </div>
            )}
          </div>

          <form className="elias-panel__form" onSubmit={onSubmit}>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Élias a question…"
              aria-label="Your question"
              maxLength={500}
            />
            <button type="submit" disabled={!input.trim() || busy} aria-label="Send">
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </form>
          <p className="elias-panel__safety">
            Emergency? Call <strong>112</strong> (EU) or <strong>15</strong> (France). Information only, not medical advice.
          </p>
        </section>
      )}

      {greeting && !open && (
        <button className="elias-bubble" onClick={toggle}>
          Hi, I’m Élias. Questions about your health record? Ask me.
        </button>
      )}

      <button className="elias-stage" onClick={toggle} aria-label={open ? 'Close Élias' : 'Open Élias, your health companion'} aria-expanded={open}>
        <EliasAvatar mood={mood} />
      </button>
    </div>
  );
}
