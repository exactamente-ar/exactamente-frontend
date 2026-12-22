import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DraftFilters,
  AppliedFilters,
  ResolvedDefaultScope,
} from '@/features/home/types/filter';
import { VISIBLE_FACULTY_ID } from '@/shared/services/api';
import { readStoredFaculty, type StoredFaculty } from '@/features/home/utils/storedFaculty';

const EMPTY_DRAFT: DraftFilters = {
  universityId: '',
  facultyId: '',
  careerId: '',
  planId: '',
  year: 0,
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
  return next;
}

export function buildFilterSearchParams(applied: AppliedFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (applied.search) params.set('q', applied.search);
  if (applied.universityId) params.set('university', applied.universityId);
  if (applied.facultyId) params.set('faculty', applied.facultyId);
  if (applied.careerId) params.set('career', applied.careerId);
  if (applied.planId) params.set('plan', applied.planId);
  if (applied.year) params.set('year', String(applied.year));
  if (applied.quadmester) params.set('quadmester', String(applied.quadmester));
  return params;
}

export function readInitialFilters(
  defaultScope: ResolvedDefaultScope | null,
  storedFaculty: StoredFaculty | null = null,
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
    const rawYear = careerId ? Number(params.get('year') ?? 0) : 0;
    const year = Number.isFinite(rawYear) ? rawYear : 0;
    const rawQuadmester = careerId ? Number(params.get('quadmester') ?? 0) : 0;
    const quadmester = Number.isFinite(rawQuadmester) ? rawQuadmester : 0;
    return {
      applied: { universityId, facultyId, careerId, planId, year, quadmester, search },
      urlHadUniversity: true,
    };
  }

  // La facultad que el usuario eligió la última vez gana sobre el default:
  // el que vuelve cae en su facultad, no siempre en la de arranque. La carrera
  // arranca vacía, se re-elige al cambiar de facultad.
  if (storedFaculty) {
    return {
      applied: {
        ...EMPTY_DRAFT,
        universityId: storedFaculty.universityId,
        facultyId: storedFaculty.facultyId,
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

/**
 * A URL or stored choice may still point to a faculty the site no longer lists.
 * Keeping it would leave the user with no way out, so it is dropped and the
 * default scope applies.
 */
function readVisibleFilters(defaultScope: ResolvedDefaultScope | null) {
  const stored = readStoredFaculty();
  const initial = readInitialFilters(
    defaultScope,
    stored?.facultyId === VISIBLE_FACULTY_ID ? stored : null,
  );
  const { facultyId, search } = initial.applied;
  if (!initial.urlHadUniversity || !facultyId || facultyId === VISIBLE_FACULTY_ID) return initial;
  return { applied: { ...EMPTY_APPLIED, search }, urlHadUniversity: false };
}

export const useFilterState = (defaultScope: ResolvedDefaultScope | null) => {
  const urlHadUniversityRef = useRef(false);
  const defaultScopeRef = useRef(defaultScope);
  defaultScopeRef.current = defaultScope;

  const [applied, setApplied] = useState<AppliedFilters>(() => {
    const { applied, urlHadUniversity } = readVisibleFilters(defaultScope);
    urlHadUniversityRef.current = urlHadUniversity;
    return applied;
  });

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
      history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
    }, 300);
    return () => clearTimeout(timer);
  }, [applied]);

  const commitFilter = useCallback(
    <K extends keyof DraftFilters>(key: K, value: DraftFilters[K]) => {
      setApplied((prev) => applyCascade(prev, key, value));
    },
    [],
  );

  const setSearch = useCallback((search: string) => {
    setApplied((prev) => ({ ...prev, search }));
  }, []);

  // "Restablecer filtros" mantiene la facultad actual y limpia el resto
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
