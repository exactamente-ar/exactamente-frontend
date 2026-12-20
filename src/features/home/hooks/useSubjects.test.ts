import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

vi.mock('@/shared/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/services/api')>()),
  getSubjects: vi.fn(),
}));

import { getSubjects, SUBJECTS_PAGE_LIMIT } from '@/shared/services/api';
import type { Subject } from '@/features/home/types/subjects';
import type { AppliedFilters } from '@/features/home/types/filter';
import { useSubjects } from './useSubjects';

const APPLIED: AppliedFilters = {
  universityId: 'u1',
  facultyId: 'f1',
  careerId: 'c1',
  planId: '',
  year: 0,
  quadmester: 0,
  search: '',
};

const subject = (i: number, planId = 'c1-2024'): Subject => ({
  id: `s${i}`,
  title: `Materia ${String(i).padStart(3, '0')}`,
  shortName: `M${i}`,
  description: '',
  url: `/s${i}`,
  urlMoodle: '',
  urlPrograma: '',
  correlatives: [],
  required: [],
  quadmester: 1,
  year: 1,
  careers: [
    {
      careerId: 'c1',
      planId,
      year: 1,
      quadmester: 1,
      careerName: 'Sistemas',
      facultyId: 'f1',
      facultyName: 'Exactas',
      universityName: 'UNICEN',
    },
  ],
  resourceCounts: { resumen: 0, parcial: 0, final: 0 },
});

const many = (n: number, planId?: string) =>
  Array.from({ length: n }, (_, i) => subject(i, planId));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useSubjects — total', () => {
  it('counts every matching subject, not only the visible page', async () => {
    vi.mocked(getSubjects).mockResolvedValue({ data: many(12), error: null });
    const { result } = renderHook(() => useSubjects(APPLIED, true));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.filteredSubjects).toHaveLength(9);
    expect(result.current.hasMore).toBe(true);
    expect(result.current.total).toBe(12);

    act(() => result.current.showMore());
    expect(result.current.total).toBe(12);
  });

  it('counts after the client-side plan filter', async () => {
    vi.mocked(getSubjects).mockResolvedValue({
      data: [...many(3, 'c1-2024'), subject(50, 'c1-2011')],
      error: null,
    });
    const { result } = renderHook(() => useSubjects({ ...APPLIED, planId: 'c1-2011' }, true));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.total).toBe(1);
  });

  // The API caps one page; a full page may hide more subjects, and a wrong
  // count is worse than none.
  it('is unknown when the API page came back full', async () => {
    vi.mocked(getSubjects).mockResolvedValue({ data: many(SUBJECTS_PAGE_LIMIT), error: null });
    const { result } = renderHook(() => useSubjects(APPLIED, true));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.total).toBeNull();
  });

  it('is unknown when the request fails', async () => {
    vi.mocked(getSubjects).mockResolvedValue({ data: [], error: 'boom' });
    const { result } = renderHook(() => useSubjects(APPLIED, true));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.total).toBeNull();
  });

  it('is unknown while loading', () => {
    vi.mocked(getSubjects).mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useSubjects(APPLIED, true));

    expect(result.current.total).toBeNull();
  });
});
