import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/shared/services/api', () => ({
  getFaculties: vi.fn(),
}));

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
  vi.mocked(getFaculties).mockResolvedValue({ data: [exactas, ingenieria], error: null });
});

afterEach(() => {
  act(() => publishCurrentFaculty(null));
});

describe('FacultyChip', () => {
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

  it('outside the home, shows the stored faculty as a link to the home', async () => {
    localStorage.setItem(
      STORED_FACULTY_KEY,
      JSON.stringify({ universityId: 'u1', facultyId: 'f2' }),
    );
    render(<FacultyChip />);

    const link = await screen.findByRole('link', {
      name: 'Ir al inicio (facultad: Ingeniería)',
    });
    expect(link).toHaveAttribute('href', '/');
    expect(link).toHaveTextContent('Ingeniería');
    expect(getFaculties).toHaveBeenCalledWith({ universityId: 'u1' });
  });

  it('renders nothing when no faculty is known', () => {
    const { container } = render(<FacultyChip />);

    expect(container).toBeEmptyDOMElement();
    expect(getFaculties).not.toHaveBeenCalled();
  });
});

// The hero already names the faculty: the chip only shows up once it scrolls away.
describe('FacultyChip while the hero is on screen', () => {
  afterEach(() => {
    act(() => publishHeroInView(false));
  });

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
    localStorage.setItem(
      STORED_FACULTY_KEY,
      JSON.stringify({ universityId: 'u1', facultyId: 'f1' }),
    );
    act(() => publishHeroInView(true));
    render(<FacultyChip />);

    expect(await screen.findByRole('link', { name: /Ir al inicio/ })).toBeInTheDocument();
  });
});
