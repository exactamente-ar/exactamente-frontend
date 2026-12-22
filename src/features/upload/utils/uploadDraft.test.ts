import { beforeEach, describe, expect, it } from 'vitest';
import type { UploadFormState } from '../types/form';
import { UPLOAD_DRAFT_KEY, readInitialUploadValues, saveUploadDraft } from './uploadDraft';

const FORM: UploadFormState = {
  facultyId: 'faculty-2',
  careerId: 'career-9',
  planId: 'plan-9',
  subjectId: 'subject-9',
  type: 'parcial',
  title: '',
  subtype: 'parcial',
  examYear: '2024',
  examMonth: '6',
  examDay: '',
  topic: '1',
  notes: 'nota',
  file: new File(['%PDF'], 'a.pdf', { type: 'application/pdf' }),
  imageFiles: [],
  fileMode: 'pdf',
};

beforeEach(() => {
  localStorage.clear();
});

describe('borrador del upload', () => {
  it('guarda la facultad elegida junto con el resto del formulario, sin los archivos', () => {
    saveUploadDraft(FORM);

    const saved = JSON.parse(localStorage.getItem(UPLOAD_DRAFT_KEY)!);
    expect(saved.facultyId).toBe('faculty-2');
    expect(saved.careerId).toBe('career-9');
    expect(saved).not.toHaveProperty('file');
    expect(saved).not.toHaveProperty('imageFiles');
  });

  it('al volver del login restaura la facultad elegida y consume el borrador', () => {
    saveUploadDraft(FORM);

    const values = readInitialUploadValues('');

    expect(values.facultyId).toBe('faculty-2');
    expect(values.careerId).toBe('career-9');
    expect(values.planId).toBe('plan-9');
    expect(values.subjectId).toBe('subject-9');
    expect(localStorage.getItem(UPLOAD_DRAFT_KEY)).toBeNull();
  });

  it('el borrador gana sobre los query params', () => {
    saveUploadDraft(FORM);

    const values = readInitialUploadValues('?careerId=otra&subjectId=otra');

    expect(values.careerId).toBe('career-9');
  });

  it('un borrador corrupto se ignora y se usan los query params', () => {
    localStorage.setItem(UPLOAD_DRAFT_KEY, '{no es json');

    const values = readInitialUploadValues('?careerId=c1&planId=p1&subjectId=s1&type=final');

    expect(values).toEqual({ careerId: 'c1', planId: 'p1', subjectId: 's1', type: 'final' });
  });

  it('sin borrador lee la facultad del link de la materia', () => {
    const values = readInitialUploadValues('?facultyId=f1&careerId=c1&planId=p1&subjectId=s1');

    expect(values).toEqual({ facultyId: 'f1', careerId: 'c1', planId: 'p1', subjectId: 's1' });
  });

  it('sin borrador lee los query params e ignora un tipo inválido', () => {
    const values = readInitialUploadValues('?careerId=c1&type=otro');

    expect(values).toEqual({ careerId: 'c1' });
  });
});
