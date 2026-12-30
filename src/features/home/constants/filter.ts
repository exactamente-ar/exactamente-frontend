import { INGRESO_LABEL, INGRESO_YEAR } from '@/shared/utils/ingreso';

/** Match against API `shortName` (case-insensitive) to set default scope. */
export const DEFAULT_UNIVERSITY_SHORT = 'UNICEN';
export const DEFAULT_FACULTY_SHORT = 'EXACTAS';
export const DEFAULT_CAREER_SHORT = 'Ing. en Sistemas';

export const DEFAULT_PLAN_YEAR = 2024;

/**
 * "Every plan of the career". Not an empty id: an empty plan means none was
 * chosen yet, and gets the default one picked for it.
 */
export const ALL_PLANS = 'all';

export const INITIAL_FILTERS = {
  search: '',
  quadmester: 0,
  year: null,
  careerId: '',
  planId: '',
};

export const YEARS_FILTER = [
  { label: 'Todos', value: null },
  { label: INGRESO_LABEL, value: INGRESO_YEAR },
  { label: '1º', value: 1 },
  { label: '2º', value: 2 },
  { label: '3º', value: 3 },
  { label: '4º', value: 4 },
  { label: '5º', value: 5 },
];

export const QUADMESTERS_FILTER = [
  { label: 'Todos', value: 0 },
  { label: '1º', value: 1 },
  { label: '2º', value: 2 },
];
