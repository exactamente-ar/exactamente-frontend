import { useEffect, useState } from 'react';
import { getFacultyLinks, type FacultyLinkSection } from '@/shared/services/api';

/**
 * Link sections of a faculty, without the empty ones, or `null` while they
 * load. A failed request is treated as "no links": the hero hides the block
 * instead of showing an error, since the links are a convenience and the rest
 * of the home still works.
 */
export function useFacultyLinks(facultyId: string | null): FacultyLinkSection[] | null {
  const [sections, setSections] = useState<FacultyLinkSection[] | null>(null);

  useEffect(() => {
    // Never show the previous faculty's links while the new ones load.
    setSections(facultyId ? null : []);
    if (!facultyId) return;
    let cancelled = false;
    getFacultyLinks(facultyId).then((result) => {
      if (cancelled) return;
      setSections(
        result.error === null ? result.data.filter((section) => section.links.length > 0) : [],
      );
    });
    return () => {
      cancelled = true;
    };
  }, [facultyId]);

  return sections;
}
