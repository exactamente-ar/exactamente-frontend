import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FacultyPicker from './FacultyPicker';
import { openFacultyChange } from '@/features/home/utils/facultyDialogEvents';
import { STORED_FACULTY_KEY, writeStoredFaculty } from '@/features/home/utils/storedFaculty';

const faculties = [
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
];

const renderPicker = (props: Partial<React.ComponentProps<typeof FacultyPicker>> = {}) =>
  render(
    <FacultyPicker
      universityId='u1'
      faculties={faculties}
      currentFacultyId='f1'
      onSelect={vi.fn()}
      {...props}
    />,
  );

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('FacultyPicker — onboarding', () => {
  it('se abre en la primera visita a la home', async () => {
    renderPicker();

    expect(
      await screen.findByRole('dialog', { name: '¿En qué facultad estudiás?' }),
    ).toBeInTheDocument();
  });

  it('no se abre si ya hay una facultad guardada', () => {
    writeStoredFaculty({ universityId: 'u1', facultyId: 'f1' });
    renderPicker();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('no se abre si la URL trae la universidad', () => {
    window.history.replaceState(null, '', '/?university=u1&faculty=f1');
    renderPicker();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('no se abre fuera de la home', () => {
    window.history.replaceState(null, '', '/algebra-i/resumenes');
    renderPicker();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('no bloquea la home si no hay facultades para elegir', () => {
    renderPicker({ faculties: [] });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('al elegir y confirmar guarda la facultad, avisa y se cierra', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderPicker({ onSelect });

    await user.click(await screen.findByRole('radio', { name: /Facultad de Ingeniería/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar con Ingeniería' }));

    expect(JSON.parse(localStorage.getItem(STORED_FACULTY_KEY) ?? 'null')).toEqual({
      universityId: 'u1',
      facultyId: 'f2',
    });
    expect(onSelect).toHaveBeenCalledWith('f2');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('un pedido de cambio no reemplaza al onboarding abierto', async () => {
    renderPicker();
    await screen.findByRole('dialog', { name: '¿En qué facultad estudiás?' });

    act(() => openFacultyChange());

    expect(screen.getByRole('dialog', { name: '¿En qué facultad estudiás?' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
  });
});

describe('FacultyPicker — cambiar de facultad', () => {
  beforeEach(() => {
    writeStoredFaculty({ universityId: 'u1', facultyId: 'f1' });
  });

  it('openFacultyChange() abre el modo cambiar', async () => {
    renderPicker();

    act(() => openFacultyChange());

    expect(await screen.findByRole('dialog', { name: 'Cambiar de facultad' })).toBeInTheDocument();
  });

  it('al confirmar guarda la nueva facultad y avisa', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderPicker({ onSelect });

    act(() => openFacultyChange());
    await user.click(await screen.findByRole('radio', { name: /Facultad de Ingeniería/ }));
    await user.click(screen.getByRole('button', { name: 'Cambiar a Ingeniería' }));

    expect(onSelect).toHaveBeenCalledWith('f2');
    expect(JSON.parse(localStorage.getItem(STORED_FACULTY_KEY) ?? 'null')).toEqual({
      universityId: 'u1',
      facultyId: 'f2',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('al cerrar devuelve el foco al control que lo abrió', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <>
        <button type='button' onClick={() => openFacultyChange()}>
          Exactas
        </button>
        <FacultyPicker
          universityId='u1'
          faculties={faculties}
          currentFacultyId='f1'
          onSelect={onSelect}
        />
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Exactas' });

    await user.click(trigger);
    await screen.findByRole('dialog', { name: 'Cambiar de facultad' });
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // Radix restores focus asynchronously, after its close sequence.
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(onSelect).not.toHaveBeenCalled();
  });

  // Safari doesn't focus a button on click, so the focused element at open
  // time isn't the opener: the opener has to be passed along.
  it('devuelve el foco al control que lo abrió aunque el click no lo haya enfocado', async () => {
    render(
      <>
        <button type='button'>Exactas</button>
        <FacultyPicker
          universityId='u1'
          faculties={faculties}
          currentFacultyId='f1'
          onSelect={vi.fn()}
        />
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Exactas' });
    expect(trigger).not.toHaveFocus();

    act(() => openFacultyChange(trigger));
    await screen.findByRole('dialog', { name: 'Cambiar de facultad' });
    await userEvent.setup().keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
