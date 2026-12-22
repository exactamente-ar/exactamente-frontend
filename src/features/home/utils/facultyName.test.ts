import { describe, expect, it } from 'vitest';
import { splitFacultyName } from './facultyName';

describe('splitFacultyName', () => {
  it('moves the "Facultad de" prefix out of the title', () => {
    expect(splitFacultyName('Facultad de Ciencias Exactas')).toEqual({
      prefix: 'Facultad de',
      title: 'Ciencias Exactas',
    });
  });

  it('handles the "Facultad de la/del" variants', () => {
    expect(splitFacultyName('Facultad de la Ingeniería')).toEqual({
      prefix: 'Facultad de la',
      title: 'Ingeniería',
    });
    expect(splitFacultyName('Facultad del Agro')).toEqual({
      prefix: 'Facultad del',
      title: 'Agro',
    });
  });

  it('leaves names without the prefix whole', () => {
    expect(splitFacultyName('Escuela Superior de Salud')).toEqual({
      prefix: null,
      title: 'Escuela Superior de Salud',
    });
  });

  it('does not leave an empty title behind', () => {
    expect(splitFacultyName('Facultad de')).toEqual({ prefix: null, title: 'Facultad de' });
  });
});
