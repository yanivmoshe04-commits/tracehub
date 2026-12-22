import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import type { Log } from '../src/log.ts';

export function App() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState('');
  const [service, setService] = useState('');
  const [text, setText] = useState('');

  async function loadLogs(filters: { level: string; service: string; text: string }) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.level) {
        params.set('level', filters.level);
      }
      if (filters.service) {
        params.set('service', filters.service);
      }
      if (filters.text) {
        params.set('text', filters.text);
      }
      const response = await fetch(`/logs?${params}`);
      if (!response.ok) {
        throw new Error(`Server answered ${response.status}`);
      }
      const body: { logs: Log[] } = await response.json();
      setLogs(body.logs);
    } catch {
      setError('Could not load logs. Try again in a minute.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs({ level: '', service: '', text: '' });
  }, []);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    loadLogs({ level, service, text });
  }

  if (loading) {
    return <p>Loading logs…</p>;
  }
  if (error) {
    return <p>{error}</p>;
  }

  return (
    <main>
      <h1>TraceHub</h1>
      {logs.length === 0 && <p>No logs found.</p>}
      <form onSubmit={handleSubmit}>
        <label>
          Level{' '}
          <select value={level} onChange={(event) => setLevel(event.target.value)}>
            <option value="">All</option>
            <option value="debug">debug</option>
            <option value="info">info</option>
            <option value="warn">warn</option>
            <option value="error">error</option>
          </select>
        </label>
        <label>
          Service <input value={service} onChange={(event) => setService(event.target.value)} />
        </label>
        <label>
          Text <input value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <button type="submit">Search</button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Level</th>
            <th>Service</th>
            <th>Message</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log, index) => (
            <tr key={index}>
              <td>{log.timestamp}</td>
              <td>{log.level}</td>
              <td>{log.service}</td>
              <td>{log.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
