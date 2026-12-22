import { useCallback, useState } from 'react';

/**
 * Tracks whether the image at `src` failed to load, so the caller can show a
 * placeholder instead of the browser's broken-image icon. Keyed by `src`: a
 * new image (e.g. after switching faculty) gets its own chance to load.
 */
export function useBrokenImage(src: string | null): {
  broken: boolean;
  onError: () => void;
} {
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const onError = useCallback(() => setBrokenSrc(src), [src]);
  return { broken: src !== null && brokenSrc === src, onError };
}
