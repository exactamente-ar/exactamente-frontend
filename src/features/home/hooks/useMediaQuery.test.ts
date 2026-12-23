import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { useMediaQuery } from './useMediaQuery';

type Listener = (event: MediaQueryListEvent) => void;

/** A controllable `matchMedia`: jsdom does not implement it. */
function mockMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<Listener>();
  const matchMedia = vi.fn((query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    addEventListener: (_: 'change', listener: Listener) => listeners.add(listener),
    removeEventListener: (_: 'change', listener: Listener) => listeners.delete(listener),
  }));
  vi.stubGlobal('matchMedia', matchMedia);
  return {
    matchMedia,
    listeners,
    set(next: boolean) {
      matches = next;
      listeners.forEach((listener) => listener({ matches: next } as MediaQueryListEvent));
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useMediaQuery', () => {
  it('reads the current match from the browser', () => {
    const media = mockMatchMedia(true);

    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)', false));

    expect(result.current).toBe(true);
    expect(media.matchMedia).toHaveBeenCalledWith('(min-width: 768px)');
  });

  it('updates when the query starts or stops matching', () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)', false));

    act(() => media.set(true));
    expect(result.current).toBe(true);

    act(() => media.set(false));
    expect(result.current).toBe(false);
  });

  it('stops listening on unmount', () => {
    const media = mockMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery('(min-width: 768px)', false));
    expect(media.listeners.size).toBe(1);

    unmount();

    expect(media.listeners.size).toBe(0);
  });

  it('renders the server default on the server, without touching matchMedia', () => {
    const media = mockMatchMedia(true);
    function Probe() {
      return createElement('span', null, String(useMediaQuery('(min-width: 768px)', false)));
    }

    expect(renderToString(createElement(Probe))).toBe('<span>false</span>');
    expect(media.matchMedia).not.toHaveBeenCalled();
  });
});
