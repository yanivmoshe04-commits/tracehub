// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Log } from '../src/log.ts';
import { App } from './App.tsx';

function mockFetch(response: Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => response),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('shows the logs in a table', async () => {
    const logs: Log[] = [
      {
        timestamp: '2026-12-22T10:00:00.000Z',
        level: 'error',
        service: 'payments',
        message: 'Card declined',
      },
    ];
    mockFetch(Response.json({ logs }));

    render(<App />);

    expect(await screen.findByText('Card declined')).toBeTruthy();
  });

  it('shows an error when loading fails', async () => {
    mockFetch(new Response(null, { status: 500 }));

    render(<App />);

    expect(await screen.findByText('Could not load logs. Try again in a minute.')).toBeTruthy();
  });

  it('says when there are no logs', async () => {
    mockFetch(Response.json({ logs: [] }));

    render(<App />);

    expect(await screen.findByText('No logs found.')).toBeTruthy();
  });

  it('sends the filters when the user searches', async () => {
    const fetchMock = vi.fn(async () => Response.json({ logs: [] }));
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    fireEvent.change(await screen.findByLabelText('Level'), { target: { value: 'error' } });
    fireEvent.change(screen.getByLabelText('Service'), { target: { value: 'payments' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock).toHaveBeenLastCalledWith('/logs?level=error&service=payments');
  });
});
