import { normalizeText } from '@/features/home/utils/normalizeText';

export const BRAND_COLORS = {
  purple: '#6b46c1',
  pink: '#b83280',
  yellow: '#f6e05e',
  teal: '#38b2ac',
} as const;

type BrandColor = (typeof BRAND_COLORS)[keyof typeof BRAND_COLORS];

/** The two glow colors behind a card: top-right first, top-left second. */
export type LinkSectionColors = readonly [BrandColor, BrandColor];

const { purple, pink, yellow, teal } = BRAND_COLORS;

/**
 * Checked in order, first match wins. "grupo" goes before the study material
 * so "Grupos de estudio" reads as people, not as notes.
 */
const PALETTES: ReadonlyArray<{ keywords: readonly string[]; colors: LinkSectionColors }> = [
  { keywords: ['sitio', 'web', 'oficial', 'portal'], colors: [teal, purple] },
  { keywords: ['ingres'], colors: [yellow, pink] },
  { keywords: ['grupo', 'comunidad', 'whatsapp'], colors: [teal, yellow] },
  { keywords: ['cursad', 'horario', 'parcial', 'final', 'calendario'], colors: [pink, purple] },
  { keywords: ['material', 'biblioteca', 'apunte', 'estudio'], colors: [purple, teal] },
  { keywords: ['clase', 'particular', 'profe'], colors: [pink, yellow] },
  { keywords: ['reglament', 'normativ', 'estatuto'], colors: [purple, pink] },
];

const FALLBACK: LinkSectionColors = [teal, pink];

/**
 * The glow colors of a link section card, picked from its name. Static
 * frontend styling: the backend only knows the section name, so this guesses
 * by keyword (case and accents ignored) and falls back to a pair of its own.
 */
export function linkSectionColors(sectionName: string): LinkSectionColors {
  const name = normalizeText(sectionName);
  const match = PALETTES.find(({ keywords }) => keywords.some((keyword) => name.includes(keyword)));
  return match ? match.colors : FALLBACK;
}
