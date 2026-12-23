import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type React from 'react';

vi.mock('@/shared/services/api', () => ({
  uploadResource: vi.fn(),
  checkDuplicate: vi.fn(),
}));

vi.mock('@/features/auth/hooks/useAuth', () => ({
  useAuth: () => ({ token: 'token-de-prueba', logout: vi.fn() }),
}));

import { checkDuplicate, uploadResource } from '@/shared/services/api';
import { useUploadForm } from './useUploadForm';

const mockUploadResource = vi.mocked(uploadResource);
const mockCheckDuplicate = vi.mocked(checkDuplicate);

const submitEvent = { preventDefault: () => {} } as React.FormEvent;

let gtag: ReturnType<typeof vi.fn<NonNullable<Window['gtag']>>>;

beforeEach(() => {
  vi.clearAllMocks();
  gtag = vi.fn<NonNullable<Window['gtag']>>();
  window.gtag = gtag;
});

afterEach(() => {
  delete window.gtag;
});

function renderFilledForm() {
  const { result } = renderHook(() =>
    useUploadForm({
      facultyId: 'faculty-1',
      careerId: 'career-1',
      subjectId: 'subject-1',
      type: 'resumen',
      title: 'Resumen de Álgebra',
      examYear: '2024',
      examMonth: '6',
    }),
  );
  act(() => {
    result.current.onFileChange(new File(['%PDF'], 'resumen.pdf', { type: 'application/pdf' }));
  });
  return result;
}

describe('useUploadForm — eventos de analítica', () => {
  it('registra la subida exitosa con la materia y el tipo', async () => {
    mockUploadResource.mockResolvedValue({ data: {}, error: null } as never);
    const result = renderFilledForm();

    await act(() => result.current.handleSubmit(submitEvent));

    expect(result.current.showSuccess).toBe(true);
    expect(gtag).toHaveBeenCalledWith('event', 'resource_upload', {
      subject_id: 'subject-1',
      type: 'resumen',
    });
  });

  it('no registra nada si la subida falla', async () => {
    mockUploadResource.mockResolvedValue({ data: [], error: 'Error del servidor' });
    const result = renderFilledForm();

    await act(() => result.current.handleSubmit(submitEvent));

    expect(gtag).not.toHaveBeenCalled();
  });
});

describe('useUploadForm — facultad', () => {
  it('cambiar de facultad limpia carrera, plan y materia', () => {
    const { result } = renderHook(() =>
      useUploadForm({
        facultyId: 'faculty-1',
        careerId: 'career-1',
        planId: 'plan-1',
        subjectId: 'subject-1',
      }),
    );

    act(() => result.current.onFacultyChange('faculty-2'));

    expect(result.current.formData).toMatchObject({
      facultyId: 'faculty-2',
      careerId: '',
      planId: '',
      subjectId: '',
    });
  });

  it('preseleccionar la facultad actual no pisa la que vino del borrador', () => {
    const { result } = renderHook(() =>
      useUploadForm({ facultyId: 'faculty-borrador', careerId: 'career-1' }),
    );

    act(() => result.current.preselectFaculty('faculty-actual'));

    expect(result.current.formData.facultyId).toBe('faculty-borrador');
    expect(result.current.formData.careerId).toBe('career-1');
  });

  it('preseleccionar sin facultad elegida la completa sin limpiar la carrera de los query params', () => {
    const { result } = renderHook(() => useUploadForm({ careerId: 'career-1', planId: 'plan-1' }));

    act(() => result.current.preselectFaculty('faculty-actual'));

    expect(result.current.formData).toMatchObject({
      facultyId: 'faculty-actual',
      careerId: 'career-1',
      planId: 'plan-1',
    });
  });

  it('exige una facultad para enviar', async () => {
    const { result } = renderHook(() => useUploadForm());

    await act(() => result.current.handleSubmit(submitEvent));

    expect(result.current.errors.facultyId).toBe('Seleccioná una facultad');
  });

  it('después de una subida exitosa conserva la facultad y limpia el resto', async () => {
    mockUploadResource.mockResolvedValue({ data: {}, error: null } as never);
    const { result } = renderHook(() =>
      useUploadForm({
        facultyId: 'faculty-1',
        careerId: 'career-1',
        subjectId: 'subject-1',
        type: 'resumen',
        title: 'Resumen',
        examYear: '2024',
        examMonth: '6',
      }),
    );
    act(() => {
      result.current.onFileChange(new File(['%PDF'], 'r.pdf', { type: 'application/pdf' }));
    });

    await act(() => result.current.handleSubmit(submitEvent));

    expect(result.current.formData.facultyId).toBe('faculty-1');
    expect(result.current.formData.careerId).toBe('');
  });
});

describe('useUploadForm — aviso de duplicados', () => {
  // El backend compara el día en los finales: si no se manda, busca finales sin
  // día y un repetido con fecha completa pasa sin aviso.
  it('manda el día al chequear un final y frena la subida si hay similares', async () => {
    const duplicate = {
      hasSimilar: true,
      similar: [{ id: 'r1', title: 'Final - Álgebra', status: 'published' }],
    };
    mockCheckDuplicate.mockResolvedValue({ data: duplicate, error: null });
    const { result } = renderHook(() =>
      useUploadForm({
        facultyId: 'faculty-1',
        careerId: 'career-1',
        subjectId: 'subject-1',
        type: 'final',
        examYear: '2024',
        examMonth: '7',
        examDay: '15',
      }),
    );
    act(() => {
      result.current.onFileChange(new File(['%PDF'], 'final.pdf', { type: 'application/pdf' }));
    });

    await act(() => result.current.handleSubmit(submitEvent));

    expect(mockCheckDuplicate).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'final', examYear: 2024, examMonth: 7, examDay: 15 }),
      'token-de-prueba',
    );
    expect(result.current.duplicateWarning).toEqual(duplicate);
    expect(mockUploadResource).not.toHaveBeenCalled();
  });
});
