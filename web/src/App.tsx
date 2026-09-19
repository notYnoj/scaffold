import { useEffect, useState } from 'react';
import type { ApiError, BuildRequest, BuildStep } from '../../shared/types';
import type { FileEvent } from './scaffold';

export function App() {
  const [request, setRequest] = useState('');
  const [step, setStep] = useState<BuildStep | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // --- Desktop shell state (block 0.5): watched project + live save events ---
  const desktop = typeof window !== 'undefined' ? window.scaffold : undefined;
  const [root, setRoot] = useState<string | null>(null);
  const [fileCount, setFileCount] = useState(0);
  const [events, setEvents] = useState<FileEvent[]>([]);

  useEffect(() => {
    if (!desktop) return;
    // Subscribe once; newest event first, keep the last 20.
    return desktop.onFileEvent((e) => setEvents((prev) => [e, ...prev].slice(0, 20)));
  }, [desktop]);

  async function openProject() {
    if (!desktop) return;
    const res = await desktop.openProject();
    if (!res) return;
    setRoot(res.root);
    setFileCount(res.files.length);
    setEvents([]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!request.trim() || busy) return;
    setBusy(true);
    setError('');
    setStep(null);
    try {
      const body: BuildRequest = { request };
      const res = await fetch('/api/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data: BuildStep | ApiError = await res.json();
      if ('error' in data) setError(data.error);
      else setStep(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'request failed');
    } finally {
      setBusy(false);
    }
  }

  // The built HTML file, if any, to render in the live preview iframe.
  const previewHtml =
    step?.edits.find((ed) => ed.path.endsWith('index.html'))?.code ??
    step?.edits.find((ed) => ed.path.endsWith('.html'))?.code ??
    '';

  return (
    <main style={{ maxWidth: 720, margin: '2rem auto', padding: '0 1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Scaffold</h1>

      <section style={{ border: '1px solid #ddd', borderRadius: 8, padding: '1rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1rem', marginTop: 0 }}>Your project</h2>
        {!desktop && (
          <p style={{ color: '#a15c00', margin: 0 }}>
            Open this in the Scaffold desktop app to watch a real project folder.
            (Running in a plain browser tab right now.)
          </p>
        )}
        {desktop && !root && (
          <button onClick={openProject}>Open project folder…</button>
        )}
        {desktop && root && (
          <>
            <p style={{ margin: '0 0 0.5rem' }}>
              Watching <code>{root}</code> · {fileCount} files
            </p>
            <p style={{ margin: '0 0 0.25rem', color: '#666', fontSize: '0.85rem' }}>
              Save a file in your editor — it shows up here:
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.2rem', fontFamily: 'ui-monospace, monospace', fontSize: '0.85rem' }}>
              {events.length === 0 && <li style={{ color: '#999', listStyle: 'none', marginLeft: '-1.2rem' }}>…no saves yet</li>}
              {events.map((e, i) => (
                <li key={i}>
                  <strong>{e.kind}</strong> {e.path}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <form onSubmit={submit}>
        <input
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          placeholder="What do you want to build?"
          style={{ width: '100%', padding: '0.6rem', fontSize: '1rem', boxSizing: 'border-box' }}
        />
        <button type="submit" disabled={busy || !request.trim()} style={{ marginTop: '0.5rem' }}>
          {busy ? 'Building…' : 'Build'}
        </button>
      </form>
      {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}

      {step && (
        <section style={{ marginTop: '1.5rem' }}>
          <p style={{ color: '#666', fontSize: '0.85rem', margin: '0 0 0.5rem' }}>
            {step.fadeLevel} · {step.edits.length} edit{step.edits.length === 1 ? '' : 's'} ·{' '}
            {step.trace.map((t) => t.summary).join(' · ')}
          </p>

          {previewHtml && (
            <iframe
              title="preview"
              srcDoc={previewHtml}
              style={{ width: '100%', height: 320, border: '1px solid #ddd', borderRadius: 8, background: '#fff' }}
            />
          )}

          {step.edits.map((ed, i) => (
            <details key={i} style={{ marginTop: '0.75rem', border: '1px solid #eee', borderRadius: 8, padding: '0.5rem 0.75rem' }}>
              <summary style={{ cursor: 'pointer', fontFamily: 'ui-monospace, monospace' }}>
                {ed.kind} {ed.path}
              </summary>
              {ed.narration && <p style={{ color: '#555', fontSize: '0.85rem' }}>{ed.narration}</p>}
              <pre style={{ whiteSpace: 'pre-wrap', overflowX: 'auto', fontSize: '0.8rem', background: '#fafafa', padding: '0.5rem', borderRadius: 6 }}>
                {ed.code}
              </pre>
            </details>
          ))}
        </section>
      )}
    </main>
  );
}
