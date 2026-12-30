import { INGRESO_LABEL, INGRESO_YEAR } from '@/shared/utils/ingreso';
import { ALL_PLANS } from '@/features/home/constants/filter';
import type { Subject } from '@/features/home/types/subjects';

export type YearOption = { label: string; value: number | null };

/**
 * Años de cursada que tiene una carrera (o uno de sus planes), sacados de sus
 * materias. Se usa el `year` del plan y no el de la materia porque con
 * `careerId` es contra ese campo que filtra `GET /subjects?year=`: una materia
 * compartida puede estar en un año distinto en cada carrera.
 */
export function getCareerYears(subjects: Subject[], careerId: string, planId: string): number[] {
  if (!careerId) return [];
  const years = new Set<number>();
  for (const s of subjects) {
    for (const c of s.careers) {
      const inPlan = !planId || planId === ALL_PLANS || c.planId === planId;
      if (c.careerId === careerId && inPlan) years.add(c.year);
    }
  }
  return Array.from(years).sort((a, b) => a - b);
}

export function buildYearOptions(years: number[]): YearOption[] {
  return [
    { label: 'Todos', value: null },
    ...years.map((y) => ({ label: y === INGRESO_YEAR ? INGRESO_LABEL : `${y}º`, value: y })),
  ];
}
