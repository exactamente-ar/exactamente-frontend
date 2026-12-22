import type { TIPOS_MATERIA } from '@/features/home/constants/correlatives';

import type { ApiSubjectCareer, ApiResourceCounts } from '@/shared/types/contract';

/**
 * Vienen del contrato. `ApiSubjectCareer` trae además `universityId`, que la UI
 * no usa pero llega igual.
 */
export type SubjectCareer = Pick<
  ApiSubjectCareer,
  | 'careerId'
  | 'planId'
  | 'year'
  | 'quadmester'
  | 'careerName'
  | 'facultyId'
  | 'facultyName'
  | 'universityName'
>;

export type ResourceCounts = ApiResourceCounts;

export type Subject = {
  id: string;
  title: string;
  shortName: string;
  description: string;
  url: string;
  urlMoodle: string;
  urlPrograma: string;
  correlatives: string[];
  required: string[];
  /** `null`: no fixed term (workshops, internships). */
  quadmester: number | null;
  year: number;
  careers: SubjectCareer[];
  resourceCounts: ResourceCounts;
};

export type TipoMateria = (typeof TIPOS_MATERIA)[keyof typeof TIPOS_MATERIA];
