import { describe, expect, it } from 'vitest';
import { shouldShowFacultyOnboarding } from './facultyOnboarding';

const stored = { universityId: 'u1', facultyId: 'f1' };

describe('shouldShowFacultyOnboarding', () => {
  it('se muestra en la primera visita a la home, sin facultad guardada ni parámetros', () => {
    expect(shouldShowFacultyOnboarding({ storedFaculty: null, pathname: '/', search: '' })).toBe(
      true,
    );
  });

  it('ignora parámetros que no definen la facultad, como la búsqueda', () => {
    expect(
      shouldShowFacultyOnboarding({ storedFaculty: null, pathname: '/', search: '?q=algebra' }),
    ).toBe(true);
  });

  it('no se muestra si ya hay una facultad guardada', () => {
    expect(shouldShowFacultyOnboarding({ storedFaculty: stored, pathname: '/', search: '' })).toBe(
      false,
    );
  });

  it('no se muestra si la URL trae la universidad', () => {
    expect(
      shouldShowFacultyOnboarding({ storedFaculty: null, pathname: '/', search: '?university=u1' }),
    ).toBe(false);
  });

  it('no se muestra si la URL trae la facultad', () => {
    expect(
      shouldShowFacultyOnboarding({ storedFaculty: null, pathname: '/', search: '?faculty=f1' }),
    ).toBe(false);
  });

  it('no se muestra fuera de la home, por ejemplo en la página de una materia', () => {
    expect(
      shouldShowFacultyOnboarding({
        storedFaculty: null,
        pathname: '/algebra-i/resumenes',
        search: '',
      }),
    ).toBe(false);
  });
});
