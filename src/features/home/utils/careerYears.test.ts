import { describe, expect, it } from 'vitest';
import type { Subject, SubjectCareer } from '@/features/home/types/subjects';
import { ALL_PLANS } from '@/features/home/constants/filter';
import { getCareerYears, buildYearOptions } from './careerYears';

const career = (careerId: string, planId: string, year: number): SubjectCareer => ({
  careerId,
  planId,
  year,
  quadmester: 1,
  careerName: careerId,
  facultyId: 'exactas',
  facultyName: 'Exactas',
  universityName: 'UNICEN',
});

const subject = (id: string, year: number, careers: SubjectCareer[]): Subject => ({
  id,
  title: id,
  shortName: id,
  description: '',
  url: `/${id}`,
  urlMoodle: '',
  urlPrograma: '',
  correlatives: [],
  required: [],
  quadmester: 1,
  year,
  careers,
  resourceCounts: { resumen: 0, parcial: 0, final: 0 },
});

describe('getCareerYears', () => {
  it('devuelve los años de las materias de la carrera, ordenados y sin repetir', () => {
    const subjects = [
      subject('a', 3, [career('c1', 'p1', 3)]),
      subject('b', 1, [career('c1', 'p1', 1)]),
      subject('c', 1, [career('c1', 'p1', 1)]),
      subject('d', 2, [career('c1', 'p1', 2)]),
    ];

    expect(getCareerYears(subjects, 'c1', '')).toEqual([1, 2, 3]);
  });

  it('ignora las materias que no son de la carrera', () => {
    const subjects = [
      subject('a', 1, [career('c1', 'p1', 1)]),
      subject('b', 5, [career('c2', 'p9', 5)]),
    ];

    expect(getCareerYears(subjects, 'c1', '')).toEqual([1]);
  });

  it('con plan elegido, solo cuenta las materias de ese plan', () => {
    const subjects = [
      subject('a', 1, [career('c1', 'p2024', 1)]),
      subject('b', 4, [career('c1', 'p2011', 4)]),
    ];

    expect(getCareerYears(subjects, 'c1', 'p2024')).toEqual([1]);
    expect(getCareerYears(subjects, 'c1', '')).toEqual([1, 4]);
  });

  it('con todos los planes, cuenta las materias de cualquier plan de la carrera', () => {
    const subjects = [
      subject('a', 1, [career('c1', 'p1', 1)]),
      subject('b', 4, [career('c1', 'p2', 4)]),
    ];
    expect(getCareerYears(subjects, 'c1', ALL_PLANS)).toEqual([1, 4]);
  });

  it('uses the year in the career plan, not the one on the subject', () => {
    const shared = subject('it', 3, [career('accounting', 'p1', 3), career('admin', 'p2', 5)]);

    expect(getCareerYears([shared], 'admin', '')).toEqual([5]);
    expect(getCareerYears([shared], 'accounting', '')).toEqual([3]);
  });

  it('sin carrera no hay años derivables', () => {
    expect(getCareerYears([subject('a', 1, [career('c1', 'p1', 1)])], '', '')).toEqual([]);
  });
});

describe('buildYearOptions', () => {
  it('arranca con "Todos" y sigue con cada año', () => {
    expect(buildYearOptions([1, 2, 4])).toEqual([
      { label: 'Todos', value: null },
      { label: '1º', value: 1 },
      { label: '2º', value: 2 },
      { label: '4º', value: 4 },
    ]);
  });

  it('sin años queda solo "Todos"', () => {
    expect(buildYearOptions([])).toEqual([{ label: 'Todos', value: null }]);
  });

  it('offers ingreso apart from "Todos"', () => {
    expect(buildYearOptions([0, 1])).toEqual([
      { label: 'Todos', value: null },
      { label: 'Ingreso', value: 0 },
      { label: '1º', value: 1 },
    ]);
  });
});
