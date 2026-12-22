import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FacultyDialog from './FacultyDialog';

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

describe('FacultyDialog — modo onboarding', () => {
  const renderOnboarding = (onConfirm = vi.fn()) =>
    render(<FacultyDialog open mode='onboarding' faculties={faculties} onConfirm={onConfirm} />);

  it('es un diálogo modal con nombre accesible y las facultades como radios', () => {
    renderOnboarding();

    // The dialog asks for a faculty: options drop the repeated "Facultad de".
    expect(screen.queryByText(/Facultad de/)).not.toBeInTheDocument();

    const dialog = screen.getByRole('dialog', { name: '¿En qué facultad estudiás?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('radio', { name: /^Ciencias Exactas/ })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^Ingeniería/ })).toBeInTheDocument();
  });

  it('no deja confirmar hasta elegir una facultad', () => {
    renderOnboarding();

    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  });

  it('al elegir y confirmar avisa la facultad elegida', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderOnboarding(onConfirm);

    await user.click(screen.getByRole('radio', { name: /^Ingeniería/ }));
    await user.click(screen.getByRole('button', { name: 'Continuar con Ingeniería' }));

    expect(onConfirm).toHaveBeenCalledWith('f2');
  });

  it('las facultades se eligen con teclado', async () => {
    const user = userEvent.setup();
    renderOnboarding();

    screen.getByRole('radio', { name: /^Ciencias Exactas/ }).focus();
    await user.keyboard(' ');

    expect(screen.getByRole('radio', { name: /^Ciencias Exactas/ })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Continuar con Exactas' })).toBeEnabled();
  });

  it('no se puede cerrar: no tiene botón de cerrar ni responde a Escape', async () => {
    const user = userEvent.setup();
    renderOnboarding();

    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('el foco queda adentro del diálogo', async () => {
    const user = userEvent.setup();
    renderOnboarding();
    const dialog = screen.getByRole('dialog');

    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.click(screen.getByRole('radio', { name: /^Ingeniería/ }));
    for (let i = 0; i < 5; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });
});

describe('FacultyDialog — modo cambiar', () => {
  const renderChange = (props: { onConfirm?: () => void; onClose?: () => void } = {}) =>
    render(
      <FacultyDialog
        open
        mode='change'
        faculties={faculties}
        currentFacultyId='f1'
        onConfirm={props.onConfirm ?? vi.fn()}
        onClose={props.onClose ?? vi.fn()}
      />,
    );

  it('muestra el copy de cambio y la facultad actual', () => {
    renderChange();

    expect(screen.getByRole('dialog', { name: 'Cambiar de facultad' })).toBeInTheDocument();
    expect(screen.getByText('Vas a ver sus materias y links.')).toBeInTheDocument();
    // The "Actual" badge marks the current one: no eyebrow repeating its name.
    expect(screen.queryByText(/Tu facultad/)).not.toBeInTheDocument();
  });

  it('marca la facultad actual como "Actual" y arranca seleccionada', () => {
    renderChange();

    const current = screen.getByRole('radio', { name: /^Ciencias Exactas/ });
    expect(current).toBeChecked();
    expect(current).toHaveAccessibleName(/Actual/);
    expect(screen.getByRole('radio', { name: /^Ingeniería/ })).not.toHaveAccessibleName(/Actual/);
  });

  it('el botón de confirmar está deshabilitado mientras la elegida es la actual', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderChange({ onConfirm });

    expect(screen.getByRole('button', { name: 'Cambiar' })).toBeDisabled();

    await user.click(screen.getByRole('radio', { name: /^Ingeniería/ }));
    await user.click(screen.getByRole('button', { name: 'Cambiar a Ingeniería' }));

    expect(onConfirm).toHaveBeenCalledWith('f2');
  });

  it.each([
    [
      'la X',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(screen.getByRole('button', { name: 'Cerrar' }));
      },
    ],
    [
      'Cancelar',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(screen.getByRole('button', { name: 'Cancelar' }));
      },
    ],
    [
      'Escape',
      async (user: ReturnType<typeof userEvent.setup>) => {
        await user.keyboard('{Escape}');
      },
    ],
  ])('se cierra con %s', async (_label, close) => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    renderChange({ onClose, onConfirm });

    await close(user);

    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('FacultyDialog — logos', () => {
  const withLogo = [
    { ...faculties[0], logoUrl: 'https://files.example/exactas.png' },
    faculties[1],
  ];
  const renderWithLogo = () =>
    render(<FacultyDialog open mode='onboarding' faculties={withLogo} onConfirm={vi.fn()} />);

  it('shows the faculty logo, and the initials for a faculty without one', () => {
    renderWithLogo();

    const exactas = screen.getByRole('radio', { name: /^Ciencias Exactas/ }).closest('label')!;
    expect(exactas.querySelector('img')).toHaveAttribute(
      'src',
      'https://files.example/exactas.png',
    );
    expect(exactas).not.toHaveTextContent('EX');

    const ingenieria = screen.getByRole('radio', { name: /^Ingeniería/ }).closest('label')!;
    expect(ingenieria.querySelector('img')).toBeNull();
    expect(ingenieria).toHaveTextContent('IN');
  });

  it('falls back to the initials when the logo fails to load', () => {
    renderWithLogo();

    const exactas = screen.getByRole('radio', { name: /^Ciencias Exactas/ }).closest('label')!;
    fireEvent.error(exactas.querySelector('img')!);

    expect(exactas.querySelector('img')).toBeNull();
    expect(exactas).toHaveTextContent('EX');
  });
});
