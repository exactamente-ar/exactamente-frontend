import { useEffect, useMemo, useState } from 'react';
import { getSubjects } from '@/shared/services/api';
import type { Subject } from '@/features/home/types/subjects';
import { YEARS_FILTER } from '@/features/home/constants/filter';
import {
  buildYearOptions,
  getCareerYears,
  type YearOption,
} from '@/features/home/utils/careerYears';

export type YearFilterScope = {
  facultyId: string;
  careerId: string;
  planId: string;
  year: number | null;
};

/**
 * Opciones del filtro de año ajustadas a la duración de la carrera elegida.
 *
 * Pide las materias de la carrera sin year/quadmester/search (con esos filtros
 * la lista vendría recortada). Con los filtros en cero la URL coincide con la
 * de `useSubjects`, así que el cache de `api.ts` la deduplica.
 *
 * Si el año elegido no existe en la carrera/plan, llama a `resetYear`: se vuelve
 * a "Todos" en vez de acotarlo al último año, igual que el cascade de
 * `useFilterState` al cambiar de carrera. Acotar mostraría materias de un año
 * que el usuario no pidió.
 */
export const useYearFilter = (
  { facultyId, careerId, planId, year }: YearFilterScope,
  scopeReady: boolean,
  resetYear: () => void,
): YearOption[] => {
  // null = todavía no se sabe (sin carrera, cargando o error de la API).
  const [careerSubjects, setCareerSubjects] = useState<{
    careerId: string;
    subjects: Subject[];
  } | null>(null);

  useEffect(() => {
    if (!scopeReady || !careerId) return;
    let cancelled = false;
    const params: Record<string, string> = {};
    if (facultyId) params.facultyId = facultyId;
    params.careerId = careerId;
    getSubjects(params).then((result) => {
      if (cancelled) return;
      setCareerSubjects(result.error === null ? { careerId, subjects: result.data } : null);
    });
    return () => {
      cancelled = true;
    };
  }, [facultyId, careerId, scopeReady]);

  const years = useMemo(() => {
    if (!careerId || !careerSubjects || careerSubjects.careerId !== careerId) return null;
    return getCareerYears(careerSubjects.subjects, careerId, planId);
  }, [careerSubjects, careerId, planId]);

  useEffect(() => {
    if (years && year !== null && !years.includes(year)) resetYear();
  }, [years, year, resetYear]);

  return useMemo(() => (years ? buildYearOptions(years) : YEARS_FILTER), [years]);
};
