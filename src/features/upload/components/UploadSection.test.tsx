import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import type { ResolvedDefaultScope } from '@/features/home/types/filter';

vi.mock('@/features/auth/components/GoogleLoginButton', () => ({
  GoogleLoginButton: () => null,
}));

vi.mock('@/shared/services/api', () => ({
  getFaculties: vi.fn(),
  getCareers: vi.fn(),
  getCareerPlans: vi.fn(),
  getSubjects: vi.fn(),
  getMe: vi.fn(),
  uploadResource: vi.fn(),
  checkDuplicate: vi.fn(),
}));

let defaultScope: ResolvedDefaultScope | null = null;

vi.mock('@/features/home/hooks/useResolvedDefaultScope', () => ({
  useResolvedDefaultScope: () => ({ defaultScope, scopeError: null, scopeReady: true }),
}));

import { getCareerPlans, getCareers, getFaculties, getSubjects } from '@/shared/services/api';
import { STORED_FACULTY_KEY } from '@/features/home/utils/storedFaculty';
import { UPLOAD_DRAFT_KEY } from '../utils/uploadDraft';
import UploadSection from './UploadSection';

const CAREERS_BY_FACULTY: Record<string, { id: string; name: string; shortName: string }[]> = {
  exactas: [{ id: 'sistemas', name: 'Ingeniería de Sistemas', shortName: 'SIS' }],
  economicas: [{ id: 'contador', name: 'Contador Público', shortName: 'CP' }],
};

// cmdk (dentro de FilterCombobox) usa APIs de layout que jsdom no implementa.
beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollIntoView = () => {};
});

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  defaultScope = { universityId: 'unicen', facultyId: 'exactas', careerId: 'sistemas' };
  vi.mocked(getFaculties).mockResolvedValue({
    data: [
      {
        id: 'exactas',
        name: 'Ciencias Exactas',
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
  vi.mocked(getCareers).mockImplementation(async (params) => ({
    data: CAREERS_BY_FACULTY[params?.facultyId ?? ''] ?? [],
    error: null,
  }));
  vi.mocked(getCareerPlans).mockImplementation(async (careerId) => ({
    data: [{ id: `${careerId}-2024`, careerId, name: 'Plan 2024', year: 2024 }],
    error: null,
  }));
  vi.mocked(getSubjects).mockResolvedValue({ data: [], error: null });
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

function openUpload(search: string) {
  window.history.replaceState(null, '', `/upload${search}`);
  render(<UploadSection />);
  const [faculty, career] = screen.getAllByRole('combobox');
  return { faculty, career };
}

describe('UploadSection — facultad y carrera iniciales', () => {
  it('el link de una materia preselecciona su facultad aunque el usuario nunca haya guardado una', async () => {
    const { faculty, career } = openUpload('?facultyId=economicas&careerId=contador&type=resumen');

    await waitFor(() => expect(faculty).toHaveTextContent('Ciencias Económicas'));
    await waitFor(() => expect(career).toHaveTextContent('Contador Público'));
    expect(getCareers).toHaveBeenCalledWith({ facultyId: 'economicas' });
    expect(getCareers).not.toHaveBeenCalledWith({ facultyId: 'exactas' });
  });

  it('la facultad del link gana sobre la guardada en la home', async () => {
    localStorage.setItem(
      STORED_FACULTY_KEY,
      JSON.stringify({ universityId: 'unicen', facultyId: 'exactas' }),
    );

    const { faculty, career } = openUpload('?facultyId=economicas&careerId=contador');

    await waitFor(() => expect(faculty).toHaveTextContent('Ciencias Económicas'));
    await waitFor(() => expect(career).toHaveTextContent('Contador Público'));
  });

  it('el borrador del login gana sobre el link', async () => {
    localStorage.setItem(
      UPLOAD_DRAFT_KEY,
      JSON.stringify({ facultyId: 'exactas', careerId: 'sistemas', type: 'resumen' }),
    );

    const { faculty, career } = openUpload('?facultyId=economicas&careerId=contador');

    await waitFor(() => expect(faculty).toHaveTextContent('Ciencias Exactas'));
    await waitFor(() => expect(career).toHaveTextContent('Ingeniería de Sistemas'));
  });

  it('una carrera que no es de la facultad elegida no queda seleccionada', async () => {
    const { faculty, career } = openUpload('?careerId=contador&planId=contador-2024&subjectId=s1');

    await waitFor(() => expect(faculty).toHaveTextContent('Ciencias Exactas'));
    await waitFor(() => expect(career).toHaveTextContent('Seleccioná una carrera'));
    const [, , plan, subject] = screen.getAllByRole('combobox');
    await waitFor(() => expect(plan).toBeDisabled());
    expect(subject).toBeDisabled();
  });

  it('una carrera de otra facultad que la del link no queda seleccionada', async () => {
    const { faculty, career } = openUpload('?facultyId=exactas&careerId=contador');

    await waitFor(() => expect(faculty).toHaveTextContent('Ciencias Exactas'));
    await waitFor(() => expect(career).toHaveTextContent('Seleccioná una carrera'));
    const [, , plan] = screen.getAllByRole('combobox');
    await waitFor(() => expect(plan).toBeDisabled());
  });
});

describe('UploadSection — ingreso', () => {
  const subjectOfYear = (year: number) => ({
    id: 's1',
    title: 'Matemática',
    shortName: 'MAT',
    description: '',
    url: '/s1',
    urlMoodle: '',
    urlPrograma: '',
    correlatives: [],
    required: [],
    quadmester: null,
    year,
    careers: [
      {
        careerId: 'sistemas',
        careerName: 'Ingeniería de Sistemas',
        facultyId: 'exactas',
        facultyName: 'Exactas',
        universityName: 'UNICEN',
        planId: 'sistemas-2024',
        year,
        quadmester: null,
      },
    ],
    resourceCounts: { resumen: 0, parcial: 0, final: 0 },
  });
  const LINK = '?facultyId=exactas&careerId=sistemas&planId=sistemas-2024&subjectId=s1&type=final';

  it('offers only summaries and midterms, even if the link asked for a final', async () => {
    vi.mocked(getSubjects).mockResolvedValue({ data: [subjectOfYear(0)], error: null });
    openUpload(LINK);

    await waitFor(() => expect(screen.queryByRole('radio', { name: 'Final' })).toBeNull());
    expect(screen.getByRole('radio', { name: 'Parcial' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Resumen' })).toBeChecked();
  });

  it('keeps finals for every other subject', async () => {
    vi.mocked(getSubjects).mockResolvedValue({ data: [subjectOfYear(1)], error: null });
    openUpload(LINK);

    await waitFor(() => expect(screen.getAllByRole('combobox')[3]).toHaveTextContent('Matemática'));
    expect(screen.getByRole('radio', { name: 'Final' })).toBeChecked();
  });
});
