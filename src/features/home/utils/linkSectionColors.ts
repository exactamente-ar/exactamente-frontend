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
/**
 * Glow shapes, so neighbouring cards don't all light up the same corner.
 * Each takes the section's two colors (A, B) and returns a CSS background.
 */
const PATTERNS = {
  corners: (a: string, b: string) =>
    `radial-gradient(120% 90% at 90% 0%, ${a} 0%, transparent 60%), radial-gradient(90% 80% at 0% 0%, ${b} 0%, transparent 55%)`,
  diagonal: (a: string, b: string) =>
    `linear-gradient(135deg, ${a} 0%, transparent 45%), radial-gradient(70% 70% at 100% 100%, ${b} 0%, transparent 60%)`,
  sideBand: (a: string, b: string) =>
    `radial-gradient(55% 130% at 100% 40%, ${a} 0%, transparent 65%), radial-gradient(45% 55% at 0% 100%, ${b} 0%, transparent 60%)`,
  centerOrb: (a: string, b: string) =>
    `radial-gradient(60% 50% at 50% 55%, ${a} 0%, transparent 70%), radial-gradient(35% 35% at 90% 10%, ${b} 0%, transparent 70%)`,
  cone: (a: string, b: string) =>
    `conic-gradient(from 330deg at 0% 100%, transparent 0deg, ${a} 40deg, ${b} 80deg, transparent 120deg)`,
  leftWash: (a: string, b: string) =>
    `linear-gradient(90deg, ${a} 0%, transparent 55%), radial-gradient(60% 80% at 100% 0%, ${b} 0%, transparent 60%)`,
  bottomGlow: (a: string, b: string) =>
    `radial-gradient(110% 70% at 30% 100%, ${a} 0%, transparent 60%), radial-gradient(50% 50% at 100% 0%, ${b} 0%, transparent 65%)`,
} as const;

export type LinkSectionPattern = keyof typeof PATTERNS;
const PATTERN_NAMES = Object.keys(PATTERNS) as LinkSectionPattern[];

const PALETTES: ReadonlyArray<{
  keywords: readonly string[];
  colors: LinkSectionColors;
  pattern: LinkSectionPattern;
}> = [
  { keywords: ['sitio', 'web', 'oficial', 'portal'], colors: [teal, purple], pattern: 'corners' },
  { keywords: ['ingres'], colors: [yellow, pink], pattern: 'diagonal' },
  { keywords: ['grupo', 'comunidad', 'whatsapp'], colors: [teal, yellow], pattern: 'leftWash' },
  {
    keywords: ['cursad', 'horario', 'parcial', 'final', 'calendario'],
    colors: [pink, purple],
    pattern: 'sideBand',
  },
  {
    keywords: ['material', 'biblioteca', 'apunte', 'estudio'],
    colors: [purple, teal],
    pattern: 'centerOrb',
  },
  { keywords: ['clase', 'particular', 'profe'], colors: [pink, yellow], pattern: 'cone' },
  {
    keywords: ['reglament', 'normativ', 'estatuto'],
    colors: [purple, pink],
    pattern: 'bottomGlow',
  },
];

const FALLBACK: LinkSectionColors = [teal, pink];

/**
 * The glow colors of a link section card, picked from its name. Static
 * frontend styling: the backend only knows the section name, so this guesses
 * by keyword (case and accents ignored) and falls back to a pair of its own.
 */
export function linkSectionColors(sectionName: string): LinkSectionColors {
  return findPalette(sectionName)?.colors ?? FALLBACK;
}

/**
 * The card's glow: its colors laid out in a shape of its own. Unknown names
 * get a shape picked from the name itself, so it's stable between visits and
 * varies across sections.
 */
export function linkSectionBackground(sectionName: string): {
  pattern: LinkSectionPattern;
  css: string;
} {
  const palette = findPalette(sectionName);
  const pattern =
    palette?.pattern ?? PATTERN_NAMES[hash(normalizeText(sectionName)) % PATTERN_NAMES.length];
  const [a, b] = palette?.colors ?? FALLBACK;
  return { pattern, css: PATTERNS[pattern](a, b) };
}

function findPalette(sectionName: string) {
  const name = normalizeText(sectionName);
  return PALETTES.find(({ keywords }) => keywords.some((keyword) => name.includes(keyword)));
}

function hash(text: string): number {
  let h = 0;
  for (const char of text) h = (h * 31 + char.charCodeAt(0)) >>> 0;
  return h;
}
