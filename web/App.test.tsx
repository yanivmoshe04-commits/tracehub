// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Log } from '../src/log.ts';
import { App } from './App.tsx';

function mockFetch(response: Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url === '/logs/errors-over-time') {
        return Response.json({ buckets: [] });
      }
      return response;
    }),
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
  it('searches as the user changes the filters', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/logs/errors-over-time') {
        return Response.json({ buckets: [] });
      }
      return Response.json({ logs: [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    fireEvent.change(await screen.findByLabelText('Level'), { target: { value: 'error' } });
    fireEvent.change(screen.getByLabelText('Service'), { target: { value: 'payments' } });

    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith('/logs?level=error&service=payments'),
    );
  });

  it('sends one request when the filters change quickly', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/logs/errors-over-time') {
        return Response.json({ buckets: [] });
      }
      return Response.json({ logs: [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    fireEvent.change(await screen.findByLabelText('Level'), { target: { value: 'error' } });
    fireEvent.change(screen.getByLabelText('Service'), { target: { value: 'payments' } });

    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith('/logs?level=error&service=payments'),
    );
    const logsCalls = fetchMock.mock.calls.filter(([url]) => url !== '/logs/errors-over-time');
    expect(logsCalls).toHaveLength(1);
  });
});
