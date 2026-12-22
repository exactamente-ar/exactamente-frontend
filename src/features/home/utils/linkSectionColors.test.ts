import { describe, expect, it } from 'vitest';
import { BRAND_COLORS, linkSectionBackground, linkSectionColors } from './linkSectionColors';

const { purple, pink, yellow, teal } = BRAND_COLORS;
const SITES = [teal, purple];
const ENTRY = [yellow, pink];
const COURSE = [pink, purple];
const MATERIAL = [purple, teal];
const GROUPS = [teal, yellow];
const CLASSES = [pink, yellow];
const RULES = [purple, pink];
const FALLBACK = [teal, pink];

describe('linkSectionColors', () => {
  it.each([
    ['Sitios de la facultad', SITES],
    ['Ingreso', ENTRY],
    ['Cursada', COURSE],
    ['Material de estudio', MATERIAL],
    ['Grupos de estudio', GROUPS],
    ['Clases particulares', CLASSES],
    ['Reglamentaciones', RULES],
  ])('maps the production section "%s"', (name, colors) => {
    expect(linkSectionColors(name)).toEqual(colors);
  });

  it.each([
    ['Portal web oficial', SITES],
    ['Ingresantes 2027', ENTRY],
    ['Horarios', COURSE],
    ['Fechas de parciales', COURSE],
    ['Mesas de final', COURSE],
    ['Calendario académico', COURSE],
    ['Biblioteca', MATERIAL],
    ['Apuntes', MATERIAL],
    ['Comunidad', GROUPS],
    ['WhatsApp', GROUPS],
    ['Profes', CLASSES],
    ['Normativas', RULES],
    ['Estatuto', RULES],
    ['Reglamento de alumnos', RULES],
  ])('matches "%s" by keyword', (name, colors) => {
    expect(linkSectionColors(name)).toEqual(colors);
  });

  it('ignores case and accents', () => {
    expect(linkSectionColors('CALENDARIO ACADÉMICO')).toEqual(COURSE);
    expect(linkSectionColors('Página Web')).toEqual(SITES);
  });

  it('lets "grupo" win over "estudio"', () => {
    expect(linkSectionColors('Estudio en grupo')).toEqual(GROUPS);
  });

  it('falls back to its own pair for unknown names', () => {
    expect(linkSectionColors('Trámites')).toEqual(FALLBACK);
    expect(linkSectionColors('')).toEqual(FALLBACK);
  });
});

describe('linkSectionBackground', () => {
  const production = [
    'Sitios de la facultad',
    'Ingreso',
    'Cursada',
    'Material de estudio',
    'Grupos de estudio',
    'Clases particulares',
    'Reglamentaciones',
  ];

  it('gives every production section its own glow shape, not just other colors', () => {
    const shapes = production.map((name) => linkSectionBackground(name).pattern);
    expect(new Set(shapes).size).toBe(production.length);
  });

  it('paints the section colors into its CSS background', () => {
    const { css } = linkSectionBackground('Ingreso');
    expect(css).toContain(yellow);
    expect(css).toContain(pink);
  });

  it('keeps the same shape for the same unknown name, and varies it across names', () => {
    expect(linkSectionBackground('Trámites').pattern).toBe(
      linkSectionBackground('Trámites').pattern,
    );
    const unknown = ['Trámites', 'Becas', 'Deportes', 'Comedor', 'Extensión', 'Pasantías'];
    expect(new Set(unknown.map((n) => linkSectionBackground(n).pattern)).size).toBeGreaterThan(1);
  });
});
