import { useEffect, useRef, useState } from 'react';
import type { ApiError, BuildRequest, BuildStep, GateResult, HealthResponse, IntegrationStatus } from '../../shared/types';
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
        <Gate code={previewHtml || step.edits[0]?.code || ''} />
      </div>
    </div>
  );
}

// The Feynman gate: explain the code out loud (Deepgram) or by typing, then get
// scored on the four criteria. This is the teaching half — SPEC §8.
function Gate({ code }: { code: string }) {
  const [explanation, setExplanation] = useState('');
  const [result, setResult] = useState<GateResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [note, setNote] = useState('');
  const recRef = useRef<MediaRecorder | null>(null);

  async function toggleRecord() {
    if (recording) {
      recRef.current?.stop();
      return;
    }
    setNote('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        try {
          const res = await fetch('/api/stt', { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob });
          const data = await res.json();
          if (data.transcript) setExplanation((p) => (p ? p + ' ' : '') + data.transcript);
          else if (data.fallback) setNote('No Deepgram key — type your explanation instead.');
          else if (data.error) setNote(data.error);
          else setNote('No speech detected — try again or type it.');
        } catch {
          setNote('Transcription failed — type your explanation instead.');
        }
      };
      recRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setNote('Mic unavailable here — type your explanation instead.');
    }
  }

  async function grade() {
    if (!explanation.trim() || busy) return;
    setBusy(true);
    setNote('');
    setResult(null);
    try {
      const res = await fetch('/api/gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, explanation }),
      });
      const data: GateResult | ApiError = await res.json();
      if ('error' in data) setNote(data.error);
      else setResult(data);
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'grading failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gate">
      <div className="gate__head">🎙 Feynman gate — explain what this code does, in your own words</div>
      <textarea
        className="gate__input"
        value={explanation}
        onChange={(e) => setExplanation(e.target.value)}
        placeholder="Explain it out loud (record) or type it here…"
        rows={3}
      />
      <div className="gate__actions">
        <button className={`rec ${recording ? 'on' : ''}`} onClick={toggleRecord}>
          {recording ? '■ Stop' : '● Record'}
        </button>
        <button className="send" onClick={grade} disabled={busy || !explanation.trim()}>
          {busy ? 'Grading…' : 'Check my understanding'}
        </button>
      </div>
      {note && <div className="gate__note">{note}</div>}
      {result && <GateScores result={result} />}
    </div>
  );
}

function GateScores({ result }: { result: GateResult }) {
  const crit = [
    ['mechanism', 'Mechanism'],
    ['dataflow', 'Data flow'],
    ['necessity', 'Necessity'],
    ['edge', 'Edge cases'],
  ] as const;
  return (
    <div className={`scores ${result.passed ? 'pass' : 'fail'}`}>
      <div className="scores__verdict">
        {result.passed ? '✓ You’ve got it' : '↻ Not yet — let’s reframe'} · {result.total}/12
      </div>
      {crit.map(([k, label]) => (
        <div className="score-row" key={k}>
          <span className="score-row__label">{label}</span>
          <span className="score-row__pips">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`pip ${result.scores[k] > i ? 'on' : ''}`} />
            ))}
          </span>
        </div>
      ))}
      <div className="scores__link"><strong>Weakest link:</strong> {result.missingLink}</div>
    </div>
  );
}
