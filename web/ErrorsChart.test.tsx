// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ErrorBucket } from '../src/store/log-store.ts';
import { ErrorsChart } from './ErrorsChart.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ErrorsChart', () => {
  it('draws a bar for each bucket', async () => {
    const buckets: ErrorBucket[] = [
      { time: '2026-12-26T12:00:00.000Z', count: 0 },
      { time: '2026-12-26T12:01:00.000Z', count: 3 },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ buckets })),
    );

    render(<ErrorsChart />);

    expect(await screen.findByTitle(/^3 errors at/)).toBeTruthy();
  });

  it('shows an error when loading fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 500 })),
    );

    render(<ErrorsChart />);
    
    expect(await screen.findByText('Could not load the chart.')).toBeTruthy();
  });
});
