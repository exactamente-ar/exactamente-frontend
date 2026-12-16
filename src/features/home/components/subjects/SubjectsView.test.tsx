import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/shared/services/api', () => ({
  getUniversities: vi.fn(),
  getFaculties: vi.fn(),
  getCareers: vi.fn(),
  getSubjects: vi.fn(),
}));

import { getCareers, getFaculties, getSubjects, getUniversities } from '@/shared/services/api';
import { STORED_FACULTY_KEY } from '@/features/home/utils/storedFaculty';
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
      { id: 'f1', name: 'Facultad de Ciencias Exactas', shortName: 'Exactas' },
      { id: 'f2', name: 'Facultad de Ingeniería', shortName: 'Ingeniería' },
    ]),
  );
  vi.mocked(getCareers).mockResolvedValue(
    ok([{ id: 'c1', name: 'Ingeniería de Sistemas', shortName: 'Ing. en Sistemas' }]),
  );
  vi.mocked(getSubjects).mockResolvedValue(ok([]));
});

describe('SubjectsView — onboarding de facultad', () => {
  it('en la primera visita pide la facultad y, al confirmar, filtra la home por ella', async () => {
    const user = userEvent.setup();
    render(<SubjectsView />);

    await user.click(await screen.findByRole('radio', { name: /Facultad de Ingeniería/ }));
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
