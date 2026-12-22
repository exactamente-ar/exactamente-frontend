import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/shared/services/api', () => ({
  getUniversities: vi.fn(),
  getFaculties: vi.fn(),
  getCareers: vi.fn(),
  getSubjects: vi.fn(),
  getFacultyLinks: vi.fn(),
  getCareerPlans: vi.fn().mockResolvedValue({ data: [], error: null }),
}));

import {
  getCareers,
  getFaculties,
  getFacultyLinks,
  getSubjects,
  getUniversities,
} from '@/shared/services/api';
import { STORED_FACULTY_KEY } from '@/features/home/utils/storedFaculty';
import { readStoredCareer, writeStoredCareer } from '@/features/home/utils/storedCareer';
import { getCurrentFaculty } from '@/features/home/utils/currentFaculty';
import { openFacultyChange } from '@/features/home/utils/facultyDialogEvents';
import SubjectsView from './SubjectsView';

const ok = <T,>(data: T) => ({ data, error: null });

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.clearAllMocks();
  vi.mocked(getUniversities).mockResolvedValue(
    ok([{ id: 'u1', name: 'Universidad del Centro', shortName: 'UNICEN' }]),
  );
  vi.mocked(getFaculties).mockResolvedValue(
    ok([
      {
        id: 'f1',
        name: 'Facultad de Ciencias Exactas',
        shortName: 'Exactas',
        imageUrl: null,
        logoUrl: null,
        description: null,
      },
      {
        id: 'f2',
        name: 'Facultad de Ingeniería',
        shortName: 'Ingeniería',
        imageUrl: null,
        logoUrl: null,
        description: null,
      },
    ]),
  );
  vi.mocked(getCareers).mockResolvedValue(
    ok([{ id: 'c1', name: 'Ingeniería de Sistemas', shortName: 'Ing. en Sistemas' }]),
  );
  vi.mocked(getSubjects).mockResolvedValue(ok([]));
  vi.mocked(getFacultyLinks).mockResolvedValue(ok([]));
});

const storeFaculty = (facultyId: string) =>
  localStorage.setItem(STORED_FACULTY_KEY, JSON.stringify({ universityId: 'u1', facultyId }));

describe('SubjectsView — onboarding de facultad', () => {
  it('en la primera visita pide la facultad y, al confirmar, filtra la home por ella', async () => {
    const user = userEvent.setup();
    render(<SubjectsView />);

    await user.click(await screen.findByRole('radio', { name: /^Ingeniería/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar con Ingeniería' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem(STORED_FACULTY_KEY) ?? 'null')).toEqual({
      universityId: 'u1',
      facultyId: 'f2',
    });
    await waitFor(() =>
      expect(vi.mocked(getSubjects)).toHaveBeenLastCalledWith(
        expect.objectContaining({ facultyId: 'f2' }),
      ),
    );
  });

  it('con una facultad guardada no muestra el onboarding', async () => {
    localStorage.setItem(
      STORED_FACULTY_KEY,
      JSON.stringify({ universityId: 'u1', facultyId: 'f1' }),
    );
    render(<SubjectsView />);

    await waitFor(() => expect(vi.mocked(getSubjects)).toHaveBeenCalled());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('SubjectsView — hero de facultad', () => {
  it('shows the hero of the applied faculty instead of the old faculty selector', async () => {
    storeFaculty('f1');
    render(<SubjectsView />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Facultad de Ciencias Exactas' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Facultad', { exact: true })).not.toBeInTheDocument();
  });

  it('publishes the applied faculty so the header chip can show it', async () => {
    storeFaculty('f1');
    render(<SubjectsView />);

    await waitFor(() => expect(getCurrentFaculty()?.id).toBe('f1'));
  });

  it('puts the search and filters first, inside the hero card', async () => {
    storeFaculty('f1');
    render(<SubjectsView />);

    const hero = await screen.findByRole('region', { name: 'Facultad de Ciencias Exactas' });
    const search = screen.getByRole('textbox', { name: /Buscá parciales/ });
    expect(hero).toContainElement(search);
    expect(hero).toContainElement(screen.getByRole('combobox', { name: 'Carrera' }));
    // The count and "Limpiar filtros" head the list, outside the card.
    expect(hero).not.toContainElement(screen.getByRole('status'));
  });

  it('shows the search even when the faculties fail to load', async () => {
    vi.mocked(getUniversities).mockResolvedValue({ data: [], error: 'boom' });
    render(<SubjectsView />);

    expect(await screen.findByRole('textbox', { name: /Buscá parciales/ })).toBeInTheDocument();
  });

  it('changing faculty from the header chip updates the hero and the filters without a reload', async () => {
    const user = userEvent.setup();
    storeFaculty('f1');
    vi.mocked(getCareers).mockImplementation(async (params) =>
      ok(
        params?.facultyId === 'f2'
          ? [{ id: 'c2', name: 'Ingeniería Civil', shortName: 'Ing. Civil' }]
          : [{ id: 'c1', name: 'Ingeniería de Sistemas', shortName: 'Ing. en Sistemas' }],
      ),
    );
    render(<SubjectsView />);

    // The header chip (another island) asks for the dialog through this event.
    await screen.findByRole('heading', { level: 1, name: 'Facultad de Ciencias Exactas' });
    act(() => openFacultyChange());
    await user.click(await screen.findByRole('radio', { name: /^Ingeniería/ }));
    await user.click(screen.getByRole('button', { name: 'Cambiar a Ingeniería' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Facultad de Ingeniería' }),
    ).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORED_FACULTY_KEY) ?? 'null')).toEqual({
      universityId: 'u1',
      facultyId: 'f2',
    });
    await waitFor(() => expect(getCareers).toHaveBeenLastCalledWith({ facultyId: 'f2' }));
    await waitFor(() =>
      expect(vi.mocked(getSubjects)).toHaveBeenLastCalledWith(
        expect.objectContaining({ facultyId: 'f2' }),
      ),
    );
    // Career, plan and year belong to the old faculty: they are reset.
    const lastParams = vi.mocked(getSubjects).mock.lastCall?.[0] ?? {};
    expect(lastParams).not.toHaveProperty('careerId', 'c1');
    expect(lastParams).not.toHaveProperty('planId');
    expect(lastParams).not.toHaveProperty('year');
    await waitFor(() => expect(getCurrentFaculty()?.id).toBe('f2'));
  });
});

describe('SubjectsView — faculty links', () => {
  it('shows the faculty links after the subjects list, not in the hero', async () => {
    storeFaculty('f1');
    vi.mocked(getFacultyLinks).mockResolvedValue(
      ok([
        {
          id: 's1',
          name: 'Trámites',
          links: [{ id: 'l1', label: 'SIU', url: 'https://siu.test' }],
        },
      ]),
    );
    vi.mocked(getSubjects).mockResolvedValue(
      ok([
        {
          id: 's1',
          title: 'Álgebra',
          shortName: 'ALG',
          description: '',
          url: '/s1',
          urlMoodle: '',
          urlPrograma: '',
          correlatives: [],
          required: [],
          quadmester: 1,
          year: 1,
          careers: [],
          resourceCounts: { resumen: 0, parcial: 0, final: 0 },
        },
      ]),
    );
    render(<SubjectsView />);

    const links = await screen.findByRole('region', { name: 'Links de Exactas' });
    const subject = await screen.findByText('ALG');
    const hero = screen.getByRole('heading', { level: 1 }).closest('section')!;

    expect(hero.contains(links)).toBe(false);
    expect(subject.compareDocumentPosition(links) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('SubjectsView — count and clear', () => {
  it('shows how many subjects match and clears filters keeping the faculty', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?university=u1&faculty=f2&career=c1&year=2');
    vi.mocked(getSubjects).mockResolvedValue(
      ok([
        {
          id: 's1',
          title: 'Álgebra',
          shortName: 'ALG',
          description: '',
          url: '/s1',
          urlMoodle: '',
          urlPrograma: '',
          correlatives: [],
          required: [],
          quadmester: 1,
          year: 2,
          careers: [],
          resourceCounts: { resumen: 0, parcial: 0, final: 0 },
        },
      ]),
    );
    render(<SubjectsView />);

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^1 materia$/));
    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

    await waitFor(() =>
      expect(vi.mocked(getSubjects)).toHaveBeenLastCalledWith({ facultyId: 'f2' }),
    );
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument();
  });
});

describe('SubjectsView — remembered career and plan', () => {
  const subjectIn = (planIds: string[]) => ({
    id: 's1',
    title: 'Álgebra',
    shortName: 'ALG',
    description: '',
    url: '/s1',
    urlMoodle: '',
    urlPrograma: '',
    correlatives: [],
    required: [],
    quadmester: 1,
    year: 1,
    careers: planIds.map((planId) => ({
      careerId: 'c1',
      planId,
      year: 1,
      quadmester: 1,
      careerName: 'Ingeniería de Sistemas',
      facultyId: 'f1',
      facultyName: 'Exactas',
      universityName: 'UNICEN',
    })),
    resourceCounts: { resumen: 0, parcial: 0, final: 0 },
  });

  it('comes back to the career and plan chosen in the stored faculty', async () => {
    storeFaculty('f1');
    writeStoredCareer('f1', { careerId: 'c1', planId: 'c1-2011' });
    vi.mocked(getSubjects).mockResolvedValue(ok([subjectIn(['c1-2011', 'c1-2024'])]));
    render(<SubjectsView />);

    await waitFor(() =>
      expect(vi.mocked(getSubjects)).toHaveBeenLastCalledWith(
        expect.objectContaining({ facultyId: 'f1', careerId: 'c1' }),
      ),
    );
    expect(
      await screen.findByText('Plan 2011', { selector: '[role="combobox"] span' }),
    ).toBeInTheDocument();
    expect(readStoredCareer('f1')).toEqual({ careerId: 'c1', planId: 'c1-2011' });
  });

  it('drops a stored career the faculty no longer has', async () => {
    storeFaculty('f1');
    writeStoredCareer('f1', { careerId: 'gone', planId: 'gone-2020' });
    render(<SubjectsView />);

    await waitFor(() => expect(readStoredCareer('f1')).toBeNull());
    await waitFor(() =>
      expect(vi.mocked(getSubjects)).toHaveBeenLastCalledWith({ facultyId: 'f1' }),
    );
  });

  it('replaces a stored plan the career no longer has with the default one', async () => {
    storeFaculty('f1');
    writeStoredCareer('f1', { careerId: 'c1', planId: 'c1-1990' });
    vi.mocked(getSubjects).mockResolvedValue(ok([subjectIn(['c1-2011', 'c1-2024'])]));
    render(<SubjectsView />);

    expect(
      await screen.findByText('Plan 2024', { selector: '[role="combobox"] span' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(readStoredCareer('f1')).toEqual({ careerId: 'c1', planId: 'c1-2024' }),
    );
  });
});
