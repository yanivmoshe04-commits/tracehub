import { useEffect, useState } from 'react';
import type { Log } from '../src/log.ts';

export function App() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadLogs() {
      try {
        const response = await fetch('/logs');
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
    loadLogs();
  }, []);

  if (loading) {
    return <p>Loading logs…</p>;
  }
  if (error) {
    return <p>{error}</p>;
  }

  return (
    <main>
      <h1>TraceHub</h1>
      {logs.length === 0 && <p>No logs yet.</p>}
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
