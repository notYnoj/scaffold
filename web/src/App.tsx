import { useState } from 'react';
import type { ApiError, BuildRequest, BuildTextResponse } from '../../shared/types';

export function App() {
  const [request, setRequest] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!request.trim() || busy) return;
    setBusy(true);
    setError('');
    setOutput('');
    try {
      const body: BuildRequest = { request };
      const res = await fetch('/api/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data: BuildTextResponse | ApiError = await res.json();
      if ('error' in data) setError(data.error);
      else setOutput(data.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'request failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: '2rem auto', padding: '0 1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Scaffold</h1>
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
      <pre style={{ whiteSpace: 'pre-wrap', marginTop: '1rem' }}>{output}</pre>
    </main>
  );
}
