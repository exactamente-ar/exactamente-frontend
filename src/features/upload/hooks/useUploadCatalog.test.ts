import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { Subject } from '@/features/home/types/subjects';

vi.mock('@/shared/services/api', () => ({
  getFaculties: vi.fn(),
  getCareers: vi.fn(),
  getCareerPlans: vi.fn(),
  getSubjects: vi.fn(),
}));

import { getCareerPlans, getCareers, getFaculties, getSubjects } from '@/shared/services/api';
import { useUploadCatalog, type UploadCatalogParams } from './useUploadCatalog';

const mockGetFaculties = vi.mocked(getFaculties);
const mockGetCareers = vi.mocked(getCareers);
const mockGetCareerPlans = vi.mocked(getCareerPlans);
const mockGetSubjects = vi.mocked(getSubjects);

const CAREERS_BY_FACULTY: Record<string, { id: string; name: string; shortName: string }[]> = {
  exactas: [{ id: 'sistemas', name: 'Ingeniería de Sistemas', shortName: 'SIS' }],
  economicas: [{ id: 'contador', name: 'Contador Público', shortName: 'CP' }],
};

function subject(id: string, careerId: string, planId: string): Subject {
  return {
    id,
    title: `Materia ${id}`,
    shortName: id,
    description: '',
    url: `/${id}`,
    urlMoodle: '',
    urlPrograma: '',
    correlatives: [],
    required: [],
    quadmester: 1,
    year: 1,
    careers: [
      {
        careerId,
        planId,
        year: 1,
        quadmester: 1,
        careerName: '',
        facultyId: '',
        facultyName: '',
        universityName: '',
      },
    ],
    resourceCounts: { resumen: 0, parcial: 0, final: 0 },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockGetFaculties.mockResolvedValue({
    data: [
      {
        id: 'exactas',
        name: 'Facultad de Ciencias Exactas',
        shortName: 'EXA',
        imageUrl: null,
        logoUrl: null,
        description: null,
      },
      {
        id: 'economicas',
        name: 'Ciencias Económicas',
        shortName: 'ECO',
        imageUrl: null,
        logoUrl: null,
        description: null,
      },
    ],
    error: null,
  });
  mockGetCareers.mockImplementation(async (params) => ({
    data: CAREERS_BY_FACULTY[params?.facultyId ?? ''] ?? [],
    error: null,
  }));
  mockGetCareerPlans.mockImplementation(async (careerId) => ({
    data: [
      { id: `${careerId}-2011`, careerId, name: 'Plan 2011', year: 2011 },
      { id: `${careerId}-2024`, careerId, name: 'Plan 2024', year: 2024 },
    ],
    error: null,
  }));
  mockGetSubjects.mockImplementation(async (params) => {
    const careerId = params?.careerId ?? '';
    return {
      data: [
        subject('s-viejo', careerId, `${careerId}-2011`),
        subject('s-nuevo', careerId, `${careerId}-2024`),
      ],
      error: null,
    };
  });
});

const BASE: UploadCatalogParams = {
  universityId: 'unicen',
  facultyId: '',
  careerId: '',
  planId: '',
  onAutoSelectPlan: () => {},
  onInvalidCareer: () => {},
};

describe('useUploadCatalog — cascada facultad → carrera → plan → materia', () => {
  // The field is already labelled "Facultad": options drop the repeated prefix.
  it('carga las facultades de la universidad actual, sin el prefijo "Facultad de"', async () => {
    const { result } = renderHook(() => useUploadCatalog(BASE));

    await waitFor(() =>
      expect(result.current.faculties).toEqual([
        { value: 'exactas', label: 'Ciencias Exactas' },
        { value: 'economicas', label: 'Ciencias Económicas' },
      ]),
    );
    expect(mockGetFaculties).toHaveBeenCalledWith({ universityId: 'unicen' });
  });

  it('sin facultad no ofrece carreras', async () => {
    const { result } = renderHook(() => useUploadCatalog(BASE));

    await waitFor(() => expect(result.current.faculties).toHaveLength(2));
    expect(result.current.careers).toEqual([]);
    expect(mockGetCareers).not.toHaveBeenCalled();
  });

  it('las carreras son solo las de la facultad elegida', async () => {
    const { result } = renderHook(() => useUploadCatalog({ ...BASE, facultyId: 'exactas' }));

    await waitFor(() =>
      expect(result.current.careers).toEqual([
        { value: 'sistemas', label: 'Ingeniería de Sistemas' },
      ]),
    );
    expect(mockGetCareers).toHaveBeenCalledWith({ facultyId: 'exactas' });
  });

  it('al cambiar de facultad recarga las carreras de la nueva', async () => {
    const { result, rerender } = renderHook((p: UploadCatalogParams) => useUploadCatalog(p), {
      initialProps: { ...BASE, facultyId: 'exactas' },
    });
    await waitFor(() => expect(result.current.careers[0]?.value).toBe('sistemas'));

    rerender({ ...BASE, facultyId: 'economicas' });

    await waitFor(() =>
      expect(result.current.careers).toEqual([{ value: 'contador', label: 'Contador Público' }]),
    );
  });

  it('con carrera elegida carga sus planes y autoselecciona el plan por defecto', async () => {
    const onAutoSelectPlan = vi.fn();
    const { result } = renderHook(() =>
      useUploadCatalog({ ...BASE, facultyId: 'exactas', careerId: 'sistemas', onAutoSelectPlan }),
    );

    await waitFor(() => expect(result.current.plans).toHaveLength(2));
    expect(mockGetCareerPlans).toHaveBeenCalledWith('sistemas');
    expect(onAutoSelectPlan).toHaveBeenCalledWith('sistemas-2024');
  });

  it('no autoselecciona plan si ya hay uno elegido', async () => {
    const onAutoSelectPlan = vi.fn();
    const { result } = renderHook(() =>
      useUploadCatalog({
        ...BASE,
        facultyId: 'exactas',
        careerId: 'sistemas',
        planId: 'sistemas-2011',
        onAutoSelectPlan,
      }),
    );

    await waitFor(() => expect(result.current.plans).toHaveLength(2));
    expect(onAutoSelectPlan).not.toHaveBeenCalled();
  });

  it('las materias son las del plan elegido', async () => {
    const { result } = renderHook(() =>
      useUploadCatalog({
        ...BASE,
        facultyId: 'exactas',
        careerId: 'sistemas',
        planId: 'sistemas-2011',
      }),
    );

    await waitFor(() =>
      expect(result.current.subjects).toEqual([
        { value: 's-viejo', label: 'Materia s-viejo', isIngreso: false },
      ]),
    );
    expect(mockGetSubjects).toHaveBeenCalledWith({ careerId: 'sistemas' });
  });

  it('al limpiar la carrera (cambio de facultad) se vacían planes y materias', async () => {
    const { result, rerender } = renderHook((p: UploadCatalogParams) => useUploadCatalog(p), {
      initialProps: {
        ...BASE,
        facultyId: 'exactas',
        careerId: 'sistemas',
        planId: 'sistemas-2011',
      },
    });
    await waitFor(() => expect(result.current.subjects).toHaveLength(1));

    rerender({ ...BASE, facultyId: 'economicas' });

    await waitFor(() => expect(result.current.plans).toEqual([]));
    expect(result.current.subjects).toEqual([]);
  });

  it('una respuesta tardía de la facultad anterior no pisa las carreras de la nueva', async () => {
    let resolveExactas!: (v: Awaited<ReturnType<typeof getCareers>>) => void;
    mockGetCareers.mockImplementation((params) => {
      if (params?.facultyId === 'exactas') {
        return new Promise((resolve) => {
          resolveExactas = resolve;
        });
      }
      return Promise.resolve({ data: CAREERS_BY_FACULTY.economicas, error: null });
    });
    const { result, rerender } = renderHook((p: UploadCatalogParams) => useUploadCatalog(p), {
      initialProps: { ...BASE, facultyId: 'exactas' },
    });

    rerender({ ...BASE, facultyId: 'economicas' });
    await waitFor(() => expect(result.current.careers[0]?.value).toBe('contador'));
    resolveExactas({ data: CAREERS_BY_FACULTY.exactas, error: null });

    await new Promise((r) => setTimeout(r, 0));
    expect(result.current.careers).toEqual([{ value: 'contador', label: 'Contador Público' }]);
  });

  it('avisa si la carrera elegida no es de la facultad elegida', async () => {
    const onInvalidCareer = vi.fn();
    renderHook(() =>
      useUploadCatalog({ ...BASE, facultyId: 'exactas', careerId: 'contador', onInvalidCareer }),
    );

    await waitFor(() => expect(onInvalidCareer).toHaveBeenCalledTimes(1));
  });

  it('no avisa si la carrera es de la facultad, ni si no hay carrera', async () => {
    const onInvalidCareer = vi.fn();
    const { result, rerender } = renderHook((p: UploadCatalogParams) => useUploadCatalog(p), {
      initialProps: { ...BASE, facultyId: 'exactas', careerId: 'sistemas', onInvalidCareer },
    });
    await waitFor(() => expect(result.current.careers).toHaveLength(1));

    rerender({ ...BASE, facultyId: 'economicas', onInvalidCareer });
    await waitFor(() => expect(result.current.careers[0]?.value).toBe('contador'));

    expect(onInvalidCareer).not.toHaveBeenCalled();
  });

  it('si falla la carga de carreras no descarta la carrera elegida', async () => {
    mockGetCareers.mockResolvedValue({ data: [], error: 'boom' });
    const onInvalidCareer = vi.fn();
    renderHook(() =>
      useUploadCatalog({ ...BASE, facultyId: 'exactas', careerId: 'sistemas', onInvalidCareer }),
    );

    await new Promise((r) => setTimeout(r, 0));
    expect(onInvalidCareer).not.toHaveBeenCalled();
  });
});
