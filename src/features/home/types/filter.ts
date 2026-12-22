import type { Subject } from './subjects';
import type { FilterOption } from '@/shared/types/filter';
import type { YearOption } from '@/features/home/utils/careerYears';

export type { FilterOption };

/** Default UNICEN + EXACTAS + C1 scope once resolved from the API. */
export type ResolvedDefaultScope = {
  universityId: string;
  facultyId: string;
  careerId: string;
};

export type DraftFilters = {
  universityId: string;
  facultyId: string;
  careerId: string;
  planId: string;
  year: number;
  quadmester: number;
};

export type AppliedFilters = DraftFilters & {
  search: string;
};

export type FilterOptions = {
  universities: FilterOption[];
  faculties: FilterOption[];
  careers: FilterOption[];
  plans: FilterOption[];
  /** Años de cursada de la carrera elegida, con "Todos" primero. */
  years: YearOption[];
  loadingUniversities: boolean;
  loadingFaculties: boolean;
  loadingCareers: boolean;
  loadingPlans: boolean;
};

export type PropsFilterBar = {
  applied: AppliedFilters;
  commitFilter: <K extends keyof DraftFilters>(key: K, value: DraftFilters[K]) => void;
  setSearch: (search: string) => void;
  clearAll: () => void;
  options: FilterOptions;
  scopeError: string | null;
  /** Subjects matching the filters; null while unknown (loading, failed or truncated). */
  resultCount: number | null;
};

export type PropsListOfSubjects = {
  subjects: Subject[];
  onClearAll: () => void;
  loading: boolean;
  hasMore: boolean;
  showMore: () => void;
  activeCareerId: string;
  homeQuery: string;
};
