import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

vi.mock('@/shared/services/api', () => ({
  getSubjects: vi.fn(),
}));

import { getSubjects } from '@/shared/services/api';
import type { Subject } from '@/features/home/types/subjects';
import { YEARS_FILTER } from '@/features/home/constants/filter';
import { useYearFilter, type YearFilterScope } from './useYearFilter';

const mockGetSubjects = vi.mocked(getSubjects);

const subject = (id: string, year: number, careerId = 'c1', planId = 'p1'): Subject => ({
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
  careers: [
    {
      careerId,
      planId,
      year,
      quadmester: 1,
      careerName: careerId,
      facultyId: 'exactas',
      facultyName: 'Exactas',
      universityName: 'UNICEN',
    },
  ],
  resourceCounts: { resumen: 0, parcial: 0, final: 0 },
});

const ok = (data: Subject[]) => ({ data, error: null }) as const;

const scope = (overrides: Partial<YearFilterScope> = {}): YearFilterScope => ({
  facultyId: 'f1',
  careerId: 'c1',
  planId: '',
  year: null,
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useYearFilter', () => {
  it('sin carrera muestra los años genéricos y no pide nada', () => {
    const resetYear = vi.fn();
    const { result } = renderHook(() => useYearFilter(scope({ careerId: '' }), true, resetYear));

    expect(result.current).toEqual(YEARS_FILTER);
    expect(mockGetSubjects).not.toHaveBeenCalled();
  });

  it('con carrera muestra solo los años que tiene su plan de estudios', async () => {
    mockGetSubjects.mockResolvedValue(ok([subject('a', 1), subject('b', 2), subject('c', 3)]));
    const resetYear = vi.fn();

    const { result } = renderHook(() => useYearFilter(scope(), true, resetYear));

    await waitFor(() => expect(result.current.map((o) => o.value)).toEqual([null, 1, 2, 3]));
    expect(mockGetSubjects).toHaveBeenCalledWith({ facultyId: 'f1', careerId: 'c1' });
  });

  // Pide sin year/quadmester/search: si no, la lista vendría recortada por el
  // propio filtro de año y no se podría saber cuánto dura la carrera.
  it('pide las materias de la carrera sin el año aplicado', async () => {
    mockGetSubjects.mockResolvedValue(ok([subject('a', 1), subject('b', 2)]));

    renderHook(() => useYearFilter(scope({ year: 2 }), true, vi.fn()));

    await waitFor(() => expect(mockGetSubjects).toHaveBeenCalled());
    expect(mockGetSubjects).toHaveBeenCalledWith({ facultyId: 'f1', careerId: 'c1' });
  });

  it('resetea a "Todos" un año que no existe en la carrera', async () => {
    mockGetSubjects.mockResolvedValue(ok([subject('a', 1), subject('b', 2), subject('c', 3)]));
    const resetYear = vi.fn();

    renderHook(() => useYearFilter(scope({ year: 5 }), true, resetYear));

    await waitFor(() => expect(resetYear).toHaveBeenCalledTimes(1));
  });

  it('resetea el año que deja de existir al cambiar de plan', async () => {
    mockGetSubjects.mockResolvedValue(
      ok([subject('a', 1, 'c1', 'p2024'), subject('b', 5, 'c1', 'p2011')]),
    );
    const resetYear = vi.fn();

    const { rerender } = renderHook(
      (props: YearFilterScope) => useYearFilter(props, true, resetYear),
      {
        initialProps: scope({ planId: 'p2011', year: 5 }),
      },
    );
    await waitFor(() => expect(mockGetSubjects).toHaveBeenCalled());
    expect(resetYear).not.toHaveBeenCalled();

    rerender(scope({ planId: 'p2024', year: 5 }));

    await waitFor(() => expect(resetYear).toHaveBeenCalledTimes(1));
  });

  it('no toca un año que existe en la carrera', async () => {
    mockGetSubjects.mockResolvedValue(ok([subject('a', 1), subject('b', 2)]));
    const resetYear = vi.fn();

    const { result } = renderHook(() => useYearFilter(scope({ year: 2 }), true, resetYear));

    await waitFor(() => expect(result.current).toHaveLength(3));
    expect(resetYear).not.toHaveBeenCalled();
  });

  // Mientras carga no se sabe la duración: resetear ahí borraría el año de un
  // link compartido antes de poder validarlo.
  it('no resetea mientras las materias de la carrera no llegaron', () => {
    mockGetSubjects.mockReturnValue(new Promise(() => {}));
    const resetYear = vi.fn();

    renderHook(() => useYearFilter(scope({ year: 5 }), true, resetYear));

    expect(resetYear).not.toHaveBeenCalled();
  });

  // Si la API falla no hay de dónde sacar la duración: se cae a los años
  // genéricos en vez de esconder el filtro o borrar lo elegido.
  it('si la API falla, muestra los años genéricos y no resetea', async () => {
    mockGetSubjects.mockResolvedValue({ data: [], error: 'boom' });
    const resetYear = vi.fn();

    const { result } = renderHook(() => useYearFilter(scope({ year: 5 }), true, resetYear));

    await waitFor(() => expect(mockGetSubjects).toHaveBeenCalled());
    await Promise.resolve();
    expect(result.current).toEqual(YEARS_FILTER);
    expect(resetYear).not.toHaveBeenCalled();
  });

  it('no pide nada hasta que el scope está listo', () => {
    renderHook(() => useYearFilter(scope(), false, vi.fn()));

    expect(mockGetSubjects).not.toHaveBeenCalled();
  });
});
