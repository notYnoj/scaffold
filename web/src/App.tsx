import { useEffect, useRef, useState } from 'react';
import type { ApiError, BuildRequest, BuildStep, HealthResponse, IntegrationStatus } from '../../shared/types';
import type { FileEvent } from './scaffold';
import { Logo } from './Logo';

interface Turn {
  id: number;
  request: string;
  step?: BuildStep;
  error?: string;
  pending?: boolean;
}

const SHORT: Record<IntegrationStatus['key'], string> = {
  deepgram: 'Deepgram',
  elevenlabs: 'ElevenLabs',
  mongodb: 'Atlas',
  modal: 'Modal',
};

export function App() {
  const [request, setRequest] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState<IntegrationStatus[]>([]);

  // Desktop shell state
  const desktop = typeof window !== 'undefined' ? window.scaffold : undefined;
  const [root, setRoot] = useState<string | null>(null);
  const [fileCount, setFileCount] = useState(0);
  const [events, setEvents] = useState<FileEvent[]>([]);

  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json() as Promise<HealthResponse>)
      .then((h) => setHealth(h.integrations))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!desktop) return;
    return desktop.onFileEvent((e) => setEvents((prev) => [e, ...prev].slice(0, 20)));
  }, [desktop]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns]);

  async function openProject() {
    if (!desktop) return;
    const res = await desktop.openProject();
    if (!res) return;
    setRoot(res.root);
    setFileCount(res.files.length);
    setEvents([]);
  }

  async function submit() {
    const text = request.trim();
    if (!text || busy) return;
    const id = Date.now();
    setTurns((prev) => [...prev, { id, request: text, pending: true }]);
    setRequest('');
    setBusy(true);
    try {
      const body: BuildRequest = { request: text };
      const res = await fetch('/api/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data: BuildStep | ApiError = await res.json();
      setTurns((prev) =>
        prev.map((t) =>
          t.id === id
            ? 'error' in data
              ? { ...t, pending: false, error: data.error }
              : { ...t, pending: false, step: data }
            : t,
        ),
      );
    } catch (err) {
      setTurns((prev) =>
        prev.map((t) => (t.id === id ? { ...t, pending: false, error: err instanceof Error ? err.message : 'request failed' } : t)),
      );
    } finally {
      setBusy(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__logo"><Logo /></span>
          <div className="brand__text">
            <div className="brand__name">Scaffold</div>
            <div className="brand__tag">builds it with you</div>
          </div>
        </div>

        <div className="side-section">
          <div className="side-title">Your project</div>
          {!desktop && <div className="side-note">Open in the desktop app to watch a real folder.</div>}
          {desktop && !root && <button className="side-btn" onClick={openProject}>Open project folder…</button>}
          {desktop && root && (
            <>
              <div className="watch-path">{root}</div>
              <div className="side-note">{fileCount} files · watching on save</div>
              <ul className="events">
                {events.length === 0 && <li>…no saves yet</li>}
                {events.map((e, i) => (
                  <li key={i}><span className="k">{e.kind}</span> {e.path}</li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="health">
          <div className="side-title">Integrations</div>
          {health.length === 0 && <div className="chip"><span className="dot" /><span>…</span></div>}
          {health.map((s) => (
            <div className="chip" key={s.key} title={s.detail}>
              <span className={`dot ${s.mode === 'live' ? 'live' : ''}`} />
              <span>{SHORT[s.key]} · {s.mode}</span>
            </div>
          ))}
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <h1>Build</h1>
          <span className="sub">Tell Scaffold what you want to make — it builds it with you and teaches as it goes.</span>
        </header>

        <div className="chat" ref={chatRef}>
          {turns.length === 0 && (
            <div className="empty">
              <h2>What do you want to build?</h2>
              <p>Try “build me a habit tracker.” Scaffold writes the code, explains why, and hands you the parts worth learning.</p>
            </div>
          )}

          {turns.map((t) => (
            <div className="turn" key={t.id}>
              <div className="msg-user">{t.request}</div>
              <div className="msg-bot">
                {t.pending && <div className="card"><div className="card__body" style={{ color: 'var(--muted)' }}>Building…</div></div>}
                {t.error && <div className="alert">{t.error}</div>}
                {t.step && <BuildCard step={t.step} />}
              </div>
            </div>
          ))}
        </div>

        <div className="composer">
          <div className="composer__row">
            <textarea
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Describe what you want to build…"
              rows={1}
            />
            <button className="send" onClick={submit} disabled={busy || !request.trim()}>
              {busy ? 'Building…' : 'Build'}
            </button>
          </div>
          <div className="hint">Enter to send · Shift+Enter for a new line</div>
        </div>
      </main>
    </div>
  );
}

function BuildCard({ step }: { step: BuildStep }) {
  const previewHtml =
    step.edits.find((e) => e.path.endsWith('index.html'))?.code ??
    step.edits.find((e) => e.path.endsWith('.html'))?.code ??
    '';
  return (
    <div className="card">
      <div className="card__head">
        <span className="badge">{step.fadeLevel.replace('_', ' ')}</span>
        <span className="card__trace">{step.trace.map((t) => t.summary).join(' · ')}</span>
      </div>
      <div className="card__body">
        {previewHtml && <iframe className="preview" title="preview" srcDoc={previewHtml} />}
        {step.edits.map((ed, i) => (
          <details className="edit" key={i} open={i === 0 && !previewHtml}>
            <summary><span className="kind">{ed.kind}</span> {ed.path}</summary>
            {ed.narration && <p className="edit__narr">{ed.narration}</p>}
            <pre>{ed.code}</pre>
          </details>
        ))}
      </div>
    </div>
  );
}
