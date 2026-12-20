import { describe, expect, it } from 'vitest';
import {
  BookOpen,
  CalendarDays,
  Globe,
  GraduationCap,
  Link2,
  Presentation,
  Scale,
  Users,
} from 'lucide-react';
import { BRAND_COLORS, linkSectionLook } from './linkSectionLook';

const { purple, pink, yellow, teal } = BRAND_COLORS;

describe('linkSectionLook', () => {
  it.each([
    ['Sitios de la facultad', Globe, [teal, purple]],
    ['Ingreso', GraduationCap, [yellow, pink]],
    ['Cursada', CalendarDays, [pink, purple]],
    ['Material de estudio', BookOpen, [purple, teal]],
    ['Grupos de estudio', Users, [teal, yellow]],
    ['Clases particulares', Presentation, [pink, yellow]],
    ['Reglamentaciones', Scale, [purple, pink]],
  ])('maps the production section "%s"', (name, icon, colors) => {
    expect(linkSectionLook(name)).toEqual({ icon, colors });
  });

  it.each([
    ['Portal web oficial', Globe],
    ['Ingresantes 2027', GraduationCap],
    ['Horarios', CalendarDays],
    ['Fechas de parciales', CalendarDays],
    ['Mesas de final', CalendarDays],
    ['Calendario académico', CalendarDays],
    ['Biblioteca', BookOpen],
    ['Apuntes', BookOpen],
    ['Comunidad', Users],
    ['WhatsApp', Users],
    ['Profes', Presentation],
    ['Normativas', Scale],
    ['Estatuto', Scale],
    ['Reglamento de alumnos', Scale],
  ])('matches "%s" by keyword', (name, icon) => {
    expect(linkSectionLook(name).icon).toBe(icon);
  });

  it('ignores case and accents', () => {
    expect(linkSectionLook('CALENDARIO ACADÉMICO').icon).toBe(CalendarDays);
    expect(linkSectionLook('Página Web').icon).toBe(Globe);
  });

  it('lets "grupo" win over "estudio"', () => {
    expect(linkSectionLook('Estudio en grupo').icon).toBe(Users);
  });

  it('falls back to a generic link look for unknown names', () => {
    expect(linkSectionLook('Trámites')).toEqual({ icon: Link2, colors: [purple, teal] });
    expect(linkSectionLook('')).toEqual({ icon: Link2, colors: [purple, teal] });
  });
});
