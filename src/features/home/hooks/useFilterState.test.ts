import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { buildFilterSearchParams, readInitialFilters, useFilterState } from './useFilterState';
import type { AppliedFilters } from '@/features/home/types/filter';
import { readStoredCareer, writeStoredCareer } from '@/features/home/utils/storedCareer';
import { YEARS_FILTER } from '@/features/home/constants/filter';
import { STORED_FACULTY_KEY } from '@/features/home/utils/storedFaculty';

function setUrl(search: string) {
  window.history.replaceState(null, '', search || '/');
}

const EMPTY: AppliedFilters = {
  universityId: '',
  facultyId: '',
  careerId: '',
  planId: '',
  year: null,
  quadmester: 0,
  search: '',
};

beforeEach(() => {
  setUrl('/');
  localStorage.clear();
});

afterEach(() => {
  setUrl('/');
});

describe('readInitialFilters — prioridad de origen', () => {
  it('la URL con ?university= gana sobre todo', () => {
    setUrl('?university=uUrl&faculty=fUrl&career=cUrl');
    const { applied, urlHadUniversity } = readInitialFilters(
      { universityId: 'uDef', facultyId: 'fDef', careerId: 'cDef' },
      { universityId: 'uStored', facultyId: 'fStored' },
    );
    expect(urlHadUniversity).toBe(true);
    expect(applied.universityId).toBe('uUrl');
    expect(applied.facultyId).toBe('fUrl');
    expect(applied.careerId).toBe('cUrl');
  });

  it('sin URL, usa la facultad guardada (carrera vacía)', () => {
    const { applied } = readInitialFilters(
      { universityId: 'uDef', facultyId: 'fDef', careerId: 'cDef' },
      { universityId: 'uStored', facultyId: 'fStored' },
    );
    expect(applied.universityId).toBe('uStored');
    expect(applied.facultyId).toBe('fStored');
    expect(applied.careerId).toBe('');
  });

  it('without a URL, restores the stored career and plan of the stored faculty', () => {
    const { applied } = readInitialFilters(
      { universityId: 'uDef', facultyId: 'fDef', careerId: 'cDef' },
      { universityId: 'uStored', facultyId: 'fStored' },
      { careerId: 'cStored', planId: 'pStored' },
    );
    expect(applied).toMatchObject({
      facultyId: 'fStored',
      careerId: 'cStored',
      planId: 'pStored',
    });
  });

  it('the URL wins over the stored career', () => {
    setUrl('?university=uUrl&faculty=fUrl');
    const { applied } = readInitialFilters(
      null,
      { universityId: 'uStored', facultyId: 'fStored' },
      { careerId: 'cStored', planId: 'pStored' },
    );
    expect(applied.careerId).toBe('');
    expect(applied.planId).toBe('');
  });

  it('sin URL ni guardada, cae en el default scope', () => {
    const { applied } = readInitialFilters(
      { universityId: 'uDef', facultyId: 'fDef', careerId: 'cDef' },
      null,
    );
    expect(applied.universityId).toBe('uDef');
    expect(applied.facultyId).toBe('fDef');
    expect(applied.careerId).toBe('cDef');
  });

  it('sin nada, arranca vacío', () => {
    const { applied } = readInitialFilters(null, null);
    expect(applied).toEqual(EMPTY);
  });
});

describe('ingreso year filter', () => {
  it('keeps year 0 in the URL and reads it back', () => {
    const applied = { ...EMPTY, universityId: 'u', facultyId: 'f', careerId: 'c', year: 0 };
    const qs = buildFilterSearchParams(applied).toString();
    expect(qs).toContain('year=0');
    setUrl(`?${qs}`);
    expect(readInitialFilters(null).applied.year).toBe(0);
  });

  it.each(['', 'year=', 'year=%20', 'year=abc', 'year=-1'])('reads "%s" as every year', (year) => {
    setUrl(`?university=u&faculty=f&career=c&${year}`);
    expect(readInitialFilters(null).applied.year).toBeNull();
  });

  it('drops the quadmester of a URL that asks for ingreso', () => {
    setUrl('?university=u&faculty=f&career=c&year=0&quadmester=2');
    expect(readInitialFilters(null).applied).toMatchObject({ year: 0, quadmester: 0 });
  });

  it('offers ingreso before a career is chosen', () => {
    expect(YEARS_FILTER).toContainEqual({ label: 'Ingreso', value: 0 });
  });

  // Ingreso subjects have no quadmester: both filters at once would match nothing.
  it('clears the quadmester on picking ingreso, and ingreso on picking a quadmester', () => {
    const { result } = renderHook(() => useFilterState(null));
    act(() => result.current.commitFilter('quadmester', 2));
    act(() => result.current.commitFilter('year', 0));
    expect(result.current.applied).toMatchObject({ year: 0, quadmester: 0 });

    act(() => result.current.commitFilter('quadmester', 1));
    expect(result.current.applied).toMatchObject({ year: null, quadmester: 1 });
  });
});

describe('buildFilterSearchParams', () => {
  it('solo serializa lo que tiene valor', () => {
    const qs = buildFilterSearchParams({
      ...EMPTY,
      facultyId: 'f1',
      careerId: 'c1',
    }).toString();
    expect(qs).toBe('faculty=f1&career=c1');
  });
});

describe('useFilterState', () => {
  // The home island is server-rendered without URL or localStorage. If the
  // first client render read them, hydration would keep the server's DOM
  // (e.g. filters left `disabled`) while React believes they are enabled.
  it('renders the server state first and applies the stored faculty after mount', () => {
    window.localStorage.setItem(
      'exactamente:selectedFaculty:v1',
      JSON.stringify({ universityId: 'uStored', facultyId: 'fStored' }),
    );
    const renders: AppliedFilters[] = [];
    try {
      const { result } = renderHook(() => {
        const state = useFilterState(null);
        renders.push(state.applied);
        return state;
      });
      expect(renders[0]).toEqual(EMPTY);
      expect(result.current.applied.facultyId).toBe('fStored');
    } finally {
      window.localStorage.removeItem('exactamente:selectedFaculty:v1');
    }
  });

  it('renders the server state first and applies the URL after mount', () => {
    setUrl('?university=uUrl&faculty=fUrl&q=algebra');
    const renders: AppliedFilters[] = [];
    const { result } = renderHook(() => {
      const state = useFilterState(null);
      renders.push(state.applied);
      return state;
    });
    expect(renders[0]).toEqual(EMPTY);
    expect(result.current.applied).toMatchObject({
      universityId: 'uUrl',
      facultyId: 'fUrl',
      search: 'algebra',
    });
  });

  it('cambiar de facultad limpia carrera/plan/año en cascada', () => {
    const { result } = renderHook(() => useFilterState(null));

    act(() => {
      result.current.commitFilter('facultyId', 'f1');
      result.current.commitFilter('careerId', 'c1');
      result.current.commitFilter('year', 3);
    });
    expect(result.current.applied.careerId).toBe('c1');

    act(() => {
      result.current.commitFilter('facultyId', 'f2');
    });
    expect(result.current.applied.facultyId).toBe('f2');
    expect(result.current.applied.careerId).toBe('');
    expect(result.current.applied.year).toBeNull();
  });

  it('clearAll conserva la facultad y limpia el resto', () => {
    const { result } = renderHook(() => useFilterState(null));

    act(() => {
      result.current.commitFilter('facultyId', 'f9');
      result.current.commitFilter('careerId', 'c9');
      result.current.setSearch('algo');
    });

    act(() => {
      result.current.clearAll();
    });

    expect(result.current.applied.facultyId).toBe('f9');
    expect(result.current.applied.careerId).toBe('');
    expect(result.current.applied.search).toBe('');
  });

  it('restores the stored faculty career after mount, never on the first render', () => {
    localStorage.setItem(
      STORED_FACULTY_KEY,
      JSON.stringify({ universityId: 'u1', facultyId: 'f1' }),
    );
    writeStoredCareer('f1', { careerId: 'c1', planId: 'c1-2024' });
    const renders: AppliedFilters[] = [];
    const { result } = renderHook(() => {
      const state = useFilterState(null);
      renders.push(state.applied);
      return state;
    });

    expect(renders[0]).toEqual(EMPTY);
    expect(result.current.applied).toMatchObject({
      facultyId: 'f1',
      careerId: 'c1',
      planId: 'c1-2024',
    });
  });

  it('remembers the chosen career and plan for the applied faculty', () => {
    const { result } = renderHook(() => useFilterState(null));

    act(() => {
      result.current.commitFilter('facultyId', 'f1');
      result.current.commitFilter('careerId', 'c1');
      result.current.commitFilter('planId', 'c1-2011');
    });

    expect(readStoredCareer('f1')).toEqual({ careerId: 'c1', planId: 'c1-2011' });
  });

  it("changing faculty brings back that faculty's career, not the previous one", () => {
    writeStoredCareer('f2', { careerId: 'c2', planId: 'c2-2020' });
    const { result } = renderHook(() => useFilterState(null));

    act(() => {
      result.current.commitFilter('facultyId', 'f1');
      result.current.commitFilter('careerId', 'c1');
    });
    act(() => {
      result.current.commitFilter('facultyId', 'f2');
    });
    expect(result.current.applied).toMatchObject({ careerId: 'c2', planId: 'c2-2020' });

    act(() => {
      result.current.commitFilter('facultyId', 'f3');
    });
    expect(result.current.applied).toMatchObject({ careerId: '', planId: '' });
    expect(readStoredCareer('f1')).toEqual({ careerId: 'c1', planId: '' });
  });

  it('clearAll forgets the stored career of the faculty', () => {
    const { result } = renderHook(() => useFilterState(null));
    act(() => {
      result.current.commitFilter('facultyId', 'f1');
      result.current.commitFilter('careerId', 'c1');
    });

    act(() => {
      result.current.clearAll();
    });

    expect(readStoredCareer('f1')).toBeNull();
  });
});

// Astro's ClientRouter keeps its own data in history.state: dropping it breaks "back".
describe('useFilterState URL sync', () => {
  it('keeps the history state when it rewrites the URL', () => {
    vi.useFakeTimers();
    window.history.replaceState({ index: 3 }, '', '/');
    const { result } = renderHook(() => useFilterState(null));

    act(() => result.current.setSearch('algebra'));
    act(() => vi.advanceTimersByTime(300));

    expect(window.location.search).toBe('?q=algebra');
    expect(window.history.state).toEqual({ index: 3 });
    vi.useRealTimers();
  });
});
