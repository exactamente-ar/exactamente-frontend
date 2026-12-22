import { ALL_PLANS } from '@/features/home/constants/filter';
import type { Subject } from '@/features/home/types/subjects';

export type YearOption = { label: string; value: number };

/**
 * Años de cursada que tiene una carrera (o uno de sus planes), sacados de sus
 * materias. Se usa el `year` de la materia y no el del plan porque es contra
 * ese campo que filtra `GET /subjects?year=`: así ningún año ofrecido puede
 * devolver una lista vacía.
 */
export function getCareerYears(subjects: Subject[], careerId: string, planId: string): number[] {
  if (!careerId) return [];
  const years = new Set<number>();
  for (const s of subjects) {
    const inCareer = s.careers.some(
      (c) => c.careerId === careerId && (!planId || planId === ALL_PLANS || c.planId === planId),
    );
    if (inCareer) years.add(s.year);
  }
  return Array.from(years).sort((a, b) => a - b);
}

export function buildYearOptions(years: number[]): YearOption[] {
  return [{ label: 'Todos', value: 0 }, ...years.map((y) => ({ label: `${y}º`, value: y }))];
}
