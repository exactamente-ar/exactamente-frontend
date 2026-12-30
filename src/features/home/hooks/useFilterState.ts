import { INGRESO_YEAR } from '@/shared/utils/ingreso';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
  DraftFilters,
  AppliedFilters,
  ResolvedDefaultScope,
} from '@/features/home/types/filter';
import { readStoredFaculty, type StoredFaculty } from '@/features/home/utils/storedFaculty';
import {
  readStoredCareer,
  writeStoredCareer,
  type StoredCareer,
} from '@/features/home/utils/storedCareer';

const EMPTY_DRAFT: DraftFilters = {
  universityId: '',
  facultyId: '',
  careerId: '',
  planId: '',
  year: null,
  quadmester: 0,
};

const EMPTY_APPLIED: AppliedFilters = { ...EMPTY_DRAFT, search: '' };

const CASCADE_CHILDREN: Record<keyof DraftFilters, Array<keyof DraftFilters>> = {
  universityId: ['facultyId', 'careerId', 'planId', 'year', 'quadmester'],
  facultyId: ['careerId', 'planId', 'year', 'quadmester'],
  careerId: ['planId', 'year', 'quadmester'],
  planId: [],
  year: [],
  quadmester: [],
};

function applyCascade<K extends keyof DraftFilters>(
  prev: AppliedFilters,
  key: K,
  value: DraftFilters[K],
): AppliedFilters {
  const next = { ...prev, [key]: value } as AppliedFilters;
  for (const child of CASCADE_CHILDREN[key]) {
    (next as Record<string, unknown>)[child] = EMPTY_DRAFT[child];
  }
  // Ingreso subjects have no quadmester, so the two filters exclude each other.
  if (key === 'year' && value === INGRESO_YEAR) next.quadmester = 0;
  if (key === 'quadmester' && value !== 0 && next.year === INGRESO_YEAR) next.year = null;
  return next;
}

/** Only a non-negative integer is a year; anything else means every year. */
function parseYear(raw: string | null): number | null {
  if (!raw?.trim()) return null;
  const year = Number(raw);
  return Number.isInteger(year) && year >= 0 ? year : null;
}

export function buildFilterSearchParams(applied: AppliedFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (applied.search) params.set('q', applied.search);
  if (applied.universityId) params.set('university', applied.universityId);
  if (applied.facultyId) params.set('faculty', applied.facultyId);
  if (applied.careerId) params.set('career', applied.careerId);
  if (applied.planId) params.set('plan', applied.planId);
  if (applied.year !== null) params.set('year', String(applied.year));
  if (applied.quadmester) params.set('quadmester', String(applied.quadmester));
  return params;
}

export function readInitialFilters(
  defaultScope: ResolvedDefaultScope | null,
  storedFaculty: StoredFaculty | null = null,
  storedCareer: StoredCareer | null = null,
): {
  applied: AppliedFilters;
  urlHadUniversity: boolean;
} {
  if (typeof window === 'undefined') {
    if (defaultScope) {
      return {
        applied: {
          ...EMPTY_DRAFT,
          universityId: defaultScope.universityId,
          facultyId: defaultScope.facultyId,
          careerId: defaultScope.careerId,
          search: '',
        },
        urlHadUniversity: false,
      };
    }
    return { applied: { ...EMPTY_APPLIED }, urlHadUniversity: false };
  }

  const params = new URLSearchParams(window.location.search);
  const urlHadUniversity = Boolean(params.get('university'));
  const search = params.get('q') ?? '';

  if (urlHadUniversity) {
    const universityId = params.get('university') ?? '';
    const facultyId = universityId ? (params.get('faculty') ?? '') : '';
    const careerId = facultyId ? (params.get('career') ?? '') : '';
    const planId = careerId ? (params.get('plan') ?? '') : '';
    const year = careerId ? parseYear(params.get('year')) : null;
    const rawQuadmester = careerId ? Number(params.get('quadmester') ?? 0) : 0;
    // Same exclusion as in the controls: ingreso has no quadmester.
    const quadmester = year !== INGRESO_YEAR && Number.isFinite(rawQuadmester) ? rawQuadmester : 0;
    return {
      applied: { universityId, facultyId, careerId, planId, year, quadmester, search },
      urlHadUniversity: true,
    };
  }

  // La facultad que el usuario eligió la última vez gana sobre el default:
  // el que vuelve cae en su facultad, no siempre en la de arranque, con la
  // carrera y el plan que había elegido en ella (si los hay). Si esa carrera ya
  // no existe, SubjectsView la descarta al cargar las carreras.
  if (storedFaculty) {
    return {
      applied: {
        ...EMPTY_DRAFT,
        universityId: storedFaculty.universityId,
        facultyId: storedFaculty.facultyId,
        careerId: storedCareer?.careerId ?? '',
        planId: storedCareer?.careerId ? storedCareer.planId : '',
        search,
      },
      urlHadUniversity: false,
    };
  }

  if (defaultScope) {
    return {
      applied: {
        ...EMPTY_DRAFT,
        universityId: defaultScope.universityId,
        facultyId: defaultScope.facultyId,
        careerId: defaultScope.careerId,
        search,
      },
      urlHadUniversity: false,
    };
  }

  return { applied: { ...EMPTY_APPLIED, search }, urlHadUniversity: false };
}

export const useFilterState = (defaultScope: ResolvedDefaultScope | null) => {
  const urlHadUniversityRef = useRef(false);
  const defaultScopeRef = useRef(defaultScope);
  defaultScopeRef.current = defaultScope;

  // The first render must match the server one, which can't see the URL or
  // localStorage: reading them here made hydration keep the server's DOM
  // (filters stuck `disabled` for anyone with a stored faculty). They are
  // applied right after mount instead, before the browser paints.
  const [applied, setApplied] = useState<AppliedFilters>(() => ({ ...EMPTY_APPLIED }));

  useLayoutEffect(() => {
    const storedFaculty = readStoredFaculty();
    const initial = readInitialFilters(
      defaultScopeRef.current,
      storedFaculty,
      storedFaculty ? readStoredCareer(storedFaculty.facultyId) : null,
    );
    urlHadUniversityRef.current = initial.urlHadUniversity;
    setApplied(initial.applied);
  }, []);

  // Apply default scope when it resolves (no-cache case: scope was null on mount)
  useEffect(() => {
    if (!defaultScope || urlHadUniversityRef.current) return;
    setApplied((prev) => {
      if (prev.universityId || prev.facultyId) return prev;
      return {
        ...prev,
        universityId: defaultScope.universityId,
        facultyId: defaultScope.facultyId,
        careerId: defaultScope.careerId,
      };
    });
  }, [defaultScope?.universityId, defaultScope?.facultyId, defaultScope?.careerId]);

  // Sync URL when applied changes (debounced so rapid search keystrokes don't spam replaceState)
  useEffect(() => {
    const timer = setTimeout(() => {
      const qs = buildFilterSearchParams(applied).toString();
      history.replaceState(history.state, '', qs ? `?${qs}` : window.location.pathname);
    }, 300);
    return () => clearTimeout(timer);
  }, [applied]);

  // Remember the career and plan per faculty. Without a career the faculty's
  // entry is dropped: the user cleared it, or it was invalid.
  useEffect(() => {
    if (!applied.facultyId) return;
    writeStoredCareer(applied.facultyId, { careerId: applied.careerId, planId: applied.planId });
  }, [applied.facultyId, applied.careerId, applied.planId]);

  const commitFilter = useCallback(
    <K extends keyof DraftFilters>(key: K, value: DraftFilters[K]) => {
      // A new faculty comes back with the career the user had chosen in it,
      // never with the previous faculty's (the cascade already cleared it).
      const restored =
        key === 'facultyId' ? readStoredCareer(value as DraftFilters['facultyId']) : null;
      setApplied((prev) => {
        const next = applyCascade(prev, key, value);
        return restored ? { ...next, ...restored } : next;
      });
    },
    [],
  );

  const setSearch = useCallback((search: string) => {
    setApplied((prev) => ({ ...prev, search }));
  }, []);

  // "Limpiar filtros" mantiene la facultad actual y limpia el resto
  // (carrera, plan, año, cuatrimestre, búsqueda). Saltar a otra facultad al
  // resetear es desconcertante cuando hay varias.
  const clearAll = useCallback(() => {
    setApplied((prev) => {
      const ds = defaultScopeRef.current;
      return {
        ...EMPTY_APPLIED,
        universityId: prev.universityId || ds?.universityId || '',
        facultyId: prev.facultyId || ds?.facultyId || '',
      };
    });
  }, []);

  return {
    applied,
    commitFilter,
    setSearch,
    clearAll,
  };
};
