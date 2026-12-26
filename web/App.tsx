import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import type { Log } from '../src/log.ts';
import { ErrorsChart } from './ErrorsChart.tsx';

function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
  });
}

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

  return (
    <>
      <header className="header">
        <h1>TraceHub</h1>
      </header>
      <main className="content">
        <ErrorsChart />
        <form className="filters" onSubmit={handleSubmit}>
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
        {loading && <p className="status">Loading logs…</p>}
        {error && <p className="status status-error">{error}</p>}
        {!loading && !error && logs.length === 0 && <p className="status">No logs found.</p>}
        {!loading && !error && logs.length > 0 && (
          <div className="table-box">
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
                    <td className="time" title={log.timestamp}>
                      {formatTime(log.timestamp)}
                    </td>
                    <td>
                      <span className={`badge badge-${log.level}`}>{log.level}</span>
                    </td>
                    <td>{log.service}</td>
                    <td>{log.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
