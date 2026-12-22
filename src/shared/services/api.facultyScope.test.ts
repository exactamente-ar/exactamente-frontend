import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();

function respond(data: unknown[]) {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data, totalPages: 1 }) });
}

const requested = () => new URL(String(fetchMock.mock.calls[0]?.[0])).searchParams;

describe('catalog limited to Exactas', () => {
  beforeEach(() => {
    vi.resetModules();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    respond([]);
  });

  it('lists only Exactas among the faculties', async () => {
    respond([
      { id: 'eco', name: 'Económicas', shortName: 'Económicas' },
      { id: 'FACET', name: 'Exactas', shortName: 'Exactas' },
    ]);
    const { getFaculties } = await import('./api');

    const result = await getFaculties({ universityId: 'UNICEN' });

    expect(result.data.map((f) => f.id)).toEqual(['FACET']);
  });

  it.each([undefined, { facultyId: 'eco' }])(
    'asks for Exactas careers given %o',
    async (params) => {
      const { getCareers } = await import('./api');

      await getCareers(params);

      expect(requested().get('facultyId')).toBe('FACET');
    },
  );

  it('asks for Exactas subjects even if another faculty is requested', async () => {
    const { getSubjects } = await import('./api');

    await getSubjects({ facultyId: 'eco' });

    expect(requested().get('facultyId')).toBe('FACET');
  });

  it('lists only Exactas subjects in the index and sitemap', async () => {
    const { getAllSubjects } = await import('./api');

    await getAllSubjects();

    expect(requested().get('facultyId')).toBe('FACET');
  });

  it('keeps direct subject links from other faculties working', async () => {
    const { getSubjectBySlug } = await import('./api');

    await getSubjectBySlug('contabilidad-basica');

    expect(requested().get('facultyId')).toBeNull();
  });
});
