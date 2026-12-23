const PREFIX = /^(Facultad del?(?: la)?)\s+(.+)$/i;

export type FacultyNameParts = {
  /** "Facultad de", shown small above the title. Null when the name has no such prefix. */
  prefix: string | null;
  title: string;
};

/**
 * Splits "Facultad de Ciencias Exactas" into a small eyebrow ("Facultad de")
 * and a big title ("Ciencias Exactas"), as the hero design shows it. Names
 * that don't follow that pattern are shown whole.
 */
export function splitFacultyName(name: string): FacultyNameParts {
  const match = PREFIX.exec(name.trim());
  if (!match) return { prefix: null, title: name };
  return { prefix: match[1], title: match[2] };
}
