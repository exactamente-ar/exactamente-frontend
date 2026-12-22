import { useEffect, useState, useSyncExternalStore } from 'react';
import { ChevronDown, GraduationCap } from 'lucide-react';
import { getFaculties, type Faculty } from '@/shared/services/api';
import { useBrokenImage } from '@/features/home/hooks/useBrokenImage';
import { getCurrentFaculty, subscribeCurrentFaculty } from '@/features/home/utils/currentFaculty';
import { getHeroInView, subscribeHeroInView } from '@/features/home/utils/heroVisibility';
import { openFacultyChange } from '@/features/home/utils/facultyDialogEvents';
import { readStoredFaculty } from '@/features/home/utils/storedFaculty';

const getNoFaculty = () => null;
const getHeroOffScreen = () => false;

/**
 * The faculty the user picked last time, for pages other than the home. The
 * home publishes its own faculty, which always wins over this one.
 */
function useStoredFacultyDetails(enabled: boolean): Faculty | null {
  const [faculty, setFaculty] = useState<Faculty | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const stored = readStoredFaculty();
    if (!stored) return;
    let cancelled = false;
    getFaculties({ universityId: stored.universityId }).then((result) => {
      if (cancelled || result.error !== null) return;
      setFaculty(result.data.find((f) => f.id === stored.facultyId) ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return faculty;
}

/**
 * Header chip with the current faculty ("Exactas ▾").
 *
 * On the home it opens the change-faculty dialog, which only the home mounts.
 * Elsewhere it links to the home, where this same chip can change it: mounting the picker on every page would mean loading the faculties and
 * the dialog everywhere just for this button.
 */
function FacultyChip() {
  const homeFaculty = useSyncExternalStore(
    subscribeCurrentFaculty,
    getCurrentFaculty,
    getNoFaculty,
  );
  const heroInView = useSyncExternalStore(subscribeHeroInView, getHeroInView, getHeroOffScreen);
  const storedFaculty = useStoredFacultyDetails(homeFaculty === null);
  const faculty = homeFaculty ?? storedFaculty;
  const logo = useBrokenImage(faculty?.logoUrl ?? null);

  if (!faculty) return null;

  const className =
    'inline-flex min-h-9 max-w-40 flex-none items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pr-3 pl-1 text-[13px] font-semibold text-foreground transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-sm';
  const content = (
    <>
      {faculty.logoUrl && !logo.broken ? (
        <span className='flex size-[22px] flex-none overflow-hidden rounded-full border border-white/20 bg-white p-0.5 sm:size-6'>
          <img
            src={faculty.logoUrl}
            alt=''
            onError={logo.onError}
            className='h-full w-full object-contain'
          />
        </span>
      ) : (
        <span
          data-testid='faculty-chip-placeholder'
          className='flex size-[22px] flex-none items-center justify-center overflow-hidden rounded-full border border-white/20 bg-[#1c1c20] text-foreground-muted sm:size-6'
        >
          <GraduationCap aria-hidden='true' className='size-3.5' />
        </span>
      )}
      <span className='truncate'>{faculty.shortName}</span>
      <ChevronDown aria-hidden='true' className='size-3.5 flex-none' strokeWidth={2.2} />
    </>
  );

  // On the home the hero already names the faculty: the chip waits until it
  // scrolls away. It keeps its space so the header doesn't jump, and is inert
  // (out of the tab order and the accessibility tree) while hidden.
  const hidden = homeFaculty !== null && heroInView;

  return (
    <div
      inert={hidden}
      aria-hidden={hidden || undefined}
      className={`flex min-w-0 items-center gap-2.5 transition-[opacity,translate] duration-200 motion-reduce:transition-none sm:gap-3.5 ${
        hidden ? 'invisible -translate-y-1 opacity-0' : 'visible translate-y-0 opacity-100'
      }`}
    >
      <span aria-hidden='true' className='h-6 w-px flex-none bg-white/20' />
      {homeFaculty ? (
        <button
          type='button'
          onClick={(event) => openFacultyChange(event.currentTarget)}
          aria-label={`Cambiar de facultad (actual: ${faculty.shortName})`}
          className={className}
        >
          {content}
        </button>
      ) : (
        <a
          href='/'
          aria-label={`Ir al inicio (facultad: ${faculty.shortName})`}
          className={className}
        >
          {content}
        </a>
      )}
    </div>
  );
}

export default FacultyChip;
