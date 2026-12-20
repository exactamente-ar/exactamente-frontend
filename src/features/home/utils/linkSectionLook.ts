import {
  BookOpen,
  CalendarDays,
  Globe,
  GraduationCap,
  Link2,
  Presentation,
  Scale,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { normalizeText } from '@/features/home/utils/normalizeText';

export const BRAND_COLORS = {
  purple: '#6b46c1',
  pink: '#b83280',
  yellow: '#f6e05e',
  teal: '#38b2ac',
} as const;

type BrandColor = (typeof BRAND_COLORS)[keyof typeof BRAND_COLORS];

export type LinkSectionLook = {
  icon: LucideIcon;
  /** The two glow colors behind the card: top-right first, top-left second. */
  colors: readonly [BrandColor, BrandColor];
};

const { purple, pink, yellow, teal } = BRAND_COLORS;

/**
 * Checked in order, first match wins. "grupo" goes before the study material
 * so "Grupos de estudio" reads as people, not as notes.
 */
const LOOKS: ReadonlyArray<{ keywords: readonly string[] } & LinkSectionLook> = [
  { keywords: ['sitio', 'web', 'oficial', 'portal'], icon: Globe, colors: [teal, purple] },
  { keywords: ['ingres'], icon: GraduationCap, colors: [yellow, pink] },
  { keywords: ['grupo', 'comunidad', 'whatsapp'], icon: Users, colors: [teal, yellow] },
  {
    keywords: ['cursad', 'horario', 'parcial', 'final', 'calendario'],
    icon: CalendarDays,
    colors: [pink, purple],
  },
  {
    keywords: ['material', 'biblioteca', 'apunte', 'estudio'],
    icon: BookOpen,
    colors: [purple, teal],
  },
  { keywords: ['clase', 'particular', 'profe'], icon: Presentation, colors: [pink, yellow] },
  { keywords: ['reglament', 'normativ', 'estatuto'], icon: Scale, colors: [purple, pink] },
];

const FALLBACK: LinkSectionLook = { icon: Link2, colors: [purple, teal] };

/**
 * The illustration of a link section card, picked from its name. Static
 * frontend art: the backend only knows the section name, so this guesses
 * by keyword (case and accents ignored) and falls back to a generic link.
 */
export function linkSectionLook(sectionName: string): LinkSectionLook {
  const name = normalizeText(sectionName);
  const match = LOOKS.find(({ keywords }) => keywords.some((keyword) => name.includes(keyword)));
  return match ? { icon: match.icon, colors: match.colors } : FALLBACK;
}
