import { useEffect, useState } from 'react';
import type { ErrorBucket } from '../src/store/log-store.ts';

function formatMinute(time: string): string {
  return new Date(time).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ErrorsChart() {
  const [buckets, setBuckets] = useState<ErrorBucket[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`/logs/errors-over-time`);
        if (!response.ok) {
          throw new Error(`Server answered ${response.status}`);
        }
        const body: { buckets: ErrorBucket[] } = await response.json();
        setBuckets(body.buckets);
      } catch {
        setError('Could not load the chart.');
      }
    }

    load();
  }, []);
  const max = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <section className="chart-box">
      <h2>Errors over time (last hour)</h2>
      {error && <p className="status status-error">{error}</p>}
      <div className="chart">
        {buckets.map((b) => (
          <div
            key={b.time}
            className="bar"
            style={{ height: `${(b.count / max) * 100}%` }}
            title={`${b.count} errors at ${formatMinute(b.time)}`}
          />
        ))}
      </div>
      {buckets.length > 0 && (
        <div className="chart-labels">
          <span>{formatMinute(buckets[0].time)}</span>
          <span>{formatMinute(buckets[buckets.length - 1].time)}</span>
        </div>
      )}
    </section>
  );
}
