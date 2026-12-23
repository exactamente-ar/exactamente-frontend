import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { navigate } from 'astro:transitions/client';
import { ChevronDown, GraduationCap } from 'lucide-react';
import FacultyDialog from './FacultyDialog';
import { getFaculties, type Faculty } from '@/shared/services/api';
import { useBrokenImage } from '@/features/home/hooks/useBrokenImage';
import { getCurrentFaculty, subscribeCurrentFaculty } from '@/features/home/utils/currentFaculty';
import { getHeroInView, subscribeHeroInView } from '@/features/home/utils/heroVisibility';
import { openFacultyChange } from '@/features/home/utils/facultyDialogEvents';
import {
  readStoredFaculty,
  subscribeStoredFaculty,
  writeStoredFaculty,
} from '@/features/home/utils/storedFaculty';

/** Pages about one subject, which belongs to one faculty. */
const SUBJECT_PAGE = /^\/[^/]+\/(resumenes|parciales|finales)\/?$/;

const getNull = () => null;
const getFalse = () => false;
const getStoredUniversityId = () => readStoredFaculty()?.universityId ?? null;
const getStoredFacultyId = () => readStoredFaculty()?.facultyId ?? null;
const getIsHome = () => window.location.pathname === '/';

/** The header persists across navigations, so the path has to be watched. */
function subscribePath(listener: () => void) {
  document.addEventListener('astro:after-swap', listener);
  window.addEventListener('popstate', listener);
  return () => {
    document.removeEventListener('astro:after-swap', listener);
    window.removeEventListener('popstate', listener);
  };
}

/** The faculties of the user's university, once one is stored. */
function useFaculties(universityId: string | null): Faculty[] {
  const [faculties, setFaculties] = useState<Faculty[]>([]);

  useEffect(() => {
    if (!universityId) return;
    let cancelled = false;
    getFaculties({ universityId }).then((result) => {
      if (cancelled || result.error !== null) return;
      setFaculties(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [universityId]);

  return faculties;
}

/**
 * Header chip with the current faculty ("Exactas ▾"), which changes it from any
 * page. On the home it opens the home's dialog; elsewhere it opens its own.
 */
function FacultyChip() {
  const homeFaculty = useSyncExternalStore(subscribeCurrentFaculty, getCurrentFaculty, getNull);
  const heroInView = useSyncExternalStore(subscribeHeroInView, getHeroInView, getNull);
  const isHome = useSyncExternalStore(subscribePath, getIsHome, getFalse);
  const universityId = useSyncExternalStore(subscribeStoredFaculty, getStoredUniversityId, getNull);
  const storedId = useSyncExternalStore(subscribeStoredFaculty, getStoredFacultyId, getNull);
  const faculties = useFaculties(universityId);
  const faculty = homeFaculty ?? faculties.find((f) => f.id === storedId) ?? null;
  const logo = useBrokenImage(faculty?.logoUrl ?? null);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  if (!faculty) return null;

  const change = (facultyId: string) => {
    setOpen(false);
    if (!universityId) return;
    writeStoredFaculty({ universityId, facultyId });
    if (SUBJECT_PAGE.test(window.location.pathname)) void navigate('/');
  };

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

  // On the home the hero already names the faculty: the chip waits until the
  // hero reports it scrolled away. It keeps its space so the header doesn't
  // jump, and is inert (out of the tab order and the accessibility tree).
  const hidden = isHome && (homeFaculty === null || heroInView !== false);

  return (
    <div
      inert={hidden}
      aria-hidden={hidden || undefined}
      className={`flex min-w-0 items-center gap-2.5 transition-[opacity,translate] duration-200 motion-reduce:transition-none sm:gap-3.5 ${
        hidden ? 'invisible -translate-y-1 opacity-0' : 'visible translate-y-0 opacity-100'
      }`}
    >
      <span aria-hidden='true' className='h-6 w-px flex-none bg-white/20' />
      <button
        ref={buttonRef}
        type='button'
        onClick={(event) => (homeFaculty ? openFacultyChange(event.currentTarget) : setOpen(true))}
        aria-label={`Cambiar de facultad (actual: ${faculty.shortName})`}
        className={`cursor-pointer ${className}`}
      >
        {content}
      </button>
      {!homeFaculty && (
        <FacultyDialog
          open={open}
          mode='change'
          faculties={faculties}
          currentFacultyId={faculty.id}
          onConfirm={change}
          onClose={() => setOpen(false)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            buttonRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}

export default FacultyChip;
