import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/shared/services/api', () => ({
  getFaculties: vi.fn(),
}));

vi.mock('astro:transitions/client', () => ({ navigate: vi.fn() }));

import { navigate } from 'astro:transitions/client';
import { getFaculties, type Faculty } from '@/shared/services/api';
import { OPEN_FACULTY_CHANGE_EVENT } from '@/features/home/utils/facultyDialogEvents';
import { publishCurrentFaculty } from '@/features/home/utils/currentFaculty';
import { publishHeroInView } from '@/features/home/utils/heroVisibility';
import { STORED_FACULTY_KEY } from '@/features/home/utils/storedFaculty';
import FacultyChip from './FacultyChip';

const exactas: Faculty = {
  id: 'f1',
  name: 'Facultad de Ciencias Exactas',
  shortName: 'Exactas',
  imageUrl: 'https://files.test/exactas.webp',
  logoUrl: 'https://files.test/exactas-logo.png',
  description: null,
};
const ingenieria: Faculty = {
  id: 'f2',
  name: 'Facultad de Ingeniería',
  shortName: 'Ingeniería',
  imageUrl: 'https://files.test/ingenieria.webp',
  logoUrl: null,
  description: null,
};

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
  vi.mocked(getFaculties).mockResolvedValue({ data: [exactas, ingenieria], error: null });
});

afterEach(() => {
  act(() => publishCurrentFaculty(null));
  act(() => publishHeroInView(null));
});

describe('FacultyChip', () => {
  beforeEach(() => {
    act(() => publishHeroInView(false));
  });

  it('on the home, opens the change-faculty dialog for the faculty the home shows', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    window.addEventListener(OPEN_FACULTY_CHANGE_EVENT, onOpen);
    publishCurrentFaculty(exactas);
    render(<FacultyChip />);

    const chip = screen.getByRole('button', {
      name: 'Cambiar de facultad (actual: Exactas)',
    });
    expect(chip).toHaveTextContent('Exactas');
    // The chip icon is the logo, never the hero background photo.
    const icon = chip.querySelector('img');
    expect(icon).toHaveAttribute('src', exactas.logoUrl);
    expect(icon).toHaveClass('object-contain');
    await user.click(chip);

    expect(onOpen).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_FACULTY_CHANGE_EVENT, onOpen);
  });

  it('follows the home when the faculty changes, without a reload', () => {
    publishCurrentFaculty(exactas);
    render(<FacultyChip />);

    act(() => publishCurrentFaculty(ingenieria));

    expect(
      screen.getByRole('button', { name: 'Cambiar de facultad (actual: Ingeniería)' }),
    ).toHaveTextContent('Ingeniería');
    // No logo: placeholder icon, even though the faculty has a background photo.
    expect(screen.getByRole('button').querySelector('img')).toBeNull();
    expect(screen.getByTestId('faculty-chip-placeholder')).toBeInTheDocument();
  });

  it('falls back to the placeholder when the logo fails to load', () => {
    publishCurrentFaculty(exactas);
    render(<FacultyChip />);

    fireEvent.error(screen.getByRole('button').querySelector('img')!);

    expect(screen.getByRole('button').querySelector('img')).toBeNull();
    expect(screen.getByTestId('faculty-chip-placeholder')).toBeInTheDocument();
  });

  const store = (facultyId: string) =>
    localStorage.setItem(STORED_FACULTY_KEY, JSON.stringify({ universityId: 'u1', facultyId }));

  async function changeFaculty(user: ReturnType<typeof userEvent.setup>) {
    await user.click(
      await screen.findByRole('button', { name: 'Cambiar de facultad (actual: Ingeniería)' }),
    );
    await user.click(screen.getByRole('radio', { name: /Exactas/ }));
    await user.click(screen.getByRole('button', { name: 'Cambiar a Exactas' }));
  }

  it('outside the home, changes the faculty without leaving the page', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/colaborar');
    store('f2');
    render(<FacultyChip />);

    await changeFaculty(user);

    expect(
      screen.getByRole('button', { name: 'Cambiar de facultad (actual: Exactas)' }),
    ).toBeInTheDocument();
    expect(localStorage.getItem(STORED_FACULTY_KEY)).toContain('"facultyId":"f1"');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
    expect(getFaculties).toHaveBeenCalledWith({ universityId: 'u1' });
  });

  // The subject on screen belongs to the previous faculty.
  it.each(['/abc/resumenes', '/abc/parciales', '/abc/finales'])(
    'on %s, goes to the home of the new faculty',
    async (path) => {
      const user = userEvent.setup();
      window.history.replaceState(null, '', path);
      store('f2');
      render(<FacultyChip />);

      await changeFaculty(user);

      expect(navigate).toHaveBeenCalledWith('/');
    },
  );

  it('on the home, waits for the hero before showing anything', async () => {
    act(() => publishHeroInView(null));
    store('f2');
    render(<FacultyChip />);
    await act(async () => {});

    expect(screen.queryByRole('button')).toBeNull();

    act(() => publishCurrentFaculty(ingenieria));
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders nothing when no faculty is known', () => {
    const { container } = render(<FacultyChip />);

    expect(container).toBeEmptyDOMElement();
    expect(getFaculties).not.toHaveBeenCalled();
  });
});

// The hero already names the faculty: the chip only shows up once it scrolls away.
describe('FacultyChip while the hero is on screen', () => {
  it('on the home, stays hidden while the hero title is visible and shows after scrolling', () => {
    publishCurrentFaculty(exactas);
    act(() => publishHeroInView(true));
    render(<FacultyChip />);

    expect(screen.queryByRole('button', { name: /Cambiar de facultad/ })).toBeNull();

    act(() => publishHeroInView(false));

    expect(
      screen.getByRole('button', { name: 'Cambiar de facultad (actual: Exactas)' }),
    ).toBeVisible();
  });

  it('off the home, always shows the stored faculty', async () => {
    window.history.replaceState(null, '', '/colaborar');
    localStorage.setItem(
      STORED_FACULTY_KEY,
      JSON.stringify({ universityId: 'u1', facultyId: 'f1' }),
    );
    act(() => publishHeroInView(true));
    render(<FacultyChip />);

    expect(await screen.findByRole('button', { name: /Cambiar de facultad/ })).toBeInTheDocument();
  });
});
