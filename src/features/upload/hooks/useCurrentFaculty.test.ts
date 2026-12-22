import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { ResolvedDefaultScope } from '@/features/home/types/filter';

let defaultScope: ResolvedDefaultScope | null = null;

vi.mock('@/features/home/hooks/useResolvedDefaultScope', () => ({
  useResolvedDefaultScope: () => ({ defaultScope, scopeError: null, scopeReady: true }),
}));

import { STORED_FACULTY_KEY } from '@/features/home/utils/storedFaculty';
import { useCurrentFaculty } from './useCurrentFaculty';

beforeEach(() => {
  localStorage.clear();
  defaultScope = { universityId: 'unicen', facultyId: 'exactas', careerId: 'sistemas' };
});

describe('useCurrentFaculty', () => {
  it('sin elección guardada usa la facultad por defecto', () => {
    const { result } = renderHook(() => useCurrentFaculty());

    expect(result.current).toEqual({ universityId: 'unicen', facultyId: 'exactas' });
  });

  it('la facultad que el usuario eligió en la home gana sobre la de defecto', () => {
    localStorage.setItem(
      STORED_FACULTY_KEY,
      JSON.stringify({ universityId: 'unicen', facultyId: 'economicas' }),
    );

    const { result } = renderHook(() => useCurrentFaculty());

    expect(result.current).toEqual({ universityId: 'unicen', facultyId: 'economicas' });
  });

  it('mientras no se resuelve el scope y no hay elección guardada, devuelve null', () => {
    defaultScope = null;

    const { result } = renderHook(() => useCurrentFaculty());

    expect(result.current).toBeNull();
  });
});
