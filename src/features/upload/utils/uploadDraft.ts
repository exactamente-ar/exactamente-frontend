import type { InitialValues } from '../hooks/useUploadForm';
import type { UploadFormState } from '../types/form';

export const UPLOAD_DRAFT_KEY = 'exactamente_upload_draft';

const RESOURCE_TYPES = ['resumen', 'parcial', 'final'] as const;

/**
 * Guarda el formulario antes de ir a loguearse, para restaurarlo al volver.
 * Los archivos no se pueden serializar, así que quedan afuera.
 */
export function saveUploadDraft(formData: UploadFormState): void {
  const { file: _file, imageFiles: _imageFiles, ...draft } = formData;
  try {
    localStorage.setItem(UPLOAD_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Cuota llena o modo privado: se pierde el borrador, no el login.
  }
}

/**
 * Valores iniciales del formulario. El borrador del login gana y se consume;
 * si no hay (o está corrupto), se leen los query params del link de la materia.
 */
export function readInitialUploadValues(search: string): InitialValues {
  try {
    const draftRaw = localStorage.getItem(UPLOAD_DRAFT_KEY);
    if (draftRaw) {
      localStorage.removeItem(UPLOAD_DRAFT_KEY);
      return JSON.parse(draftRaw) as InitialValues;
    }
  } catch {
    // Draft corrupto o localStorage inaccesible: se sigue con los query params.
  }

  const params = new URLSearchParams(search);
  const result: InitialValues = {};
  const facultyId = params.get('facultyId');
  const careerId = params.get('careerId');
  const planId = params.get('planId');
  const subjectId = params.get('subjectId');
  const type = params.get('type');
  if (facultyId) result.facultyId = facultyId;
  if (careerId) result.careerId = careerId;
  if (planId) result.planId = planId;
  if (subjectId) result.subjectId = subjectId;
  if (RESOURCE_TYPES.includes(type as (typeof RESOURCE_TYPES)[number])) {
    result.type = type as UploadFormState['type'];
  }
  return result;
}
