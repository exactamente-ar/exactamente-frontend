import { useCallback, useEffect, useRef, useState } from 'react';
import FacultyDialog, { type FacultyDialogMode } from './FacultyDialog';
import { shouldShowFacultyOnboarding } from '@/features/home/utils/facultyOnboarding';
import {
  OPEN_FACULTY_CHANGE_EVENT,
  type OpenFacultyChangeDetail,
} from '@/features/home/utils/facultyDialogEvents';
import { readStoredFaculty, writeStoredFaculty } from '@/features/home/utils/storedFaculty';
import type { Faculty } from '@/shared/services/api';

type Props = {
  universityId: string;
  faculties: Faculty[];
  currentFacultyId: string;
  /** Called after the choice is stored, so the home can filter by it. */
  onSelect: (facultyId: string) => void;
};

/**
 * Decides when the faculty dialog opens: as the first-visit onboarding, or in
 * `change` mode when another island calls `openFacultyChange()`. Saves the
 * choice under `storedFaculty` before handing it to the home.
 */
function FacultyPicker({ universityId, faculties, currentFacultyId, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<FacultyDialogMode>('onboarding');
  const openRef = useRef(false);
  openRef.current = open;
  // Radix only returns focus to its own Trigger, and the opener lives in
  // another island, so the element that had focus is remembered here.
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // Decided after hydration: the server never renders the dialog, so the home
  // HTML is always served complete behind it.
  useEffect(() => {
    const show = shouldShowFacultyOnboarding({
      storedFaculty: readStoredFaculty(),
      pathname: window.location.pathname,
      search: window.location.search,
    });
    if (!show) return;
    setMode('onboarding');
    setOpen(true);
  }, []);

  useEffect(() => {
    const openChange = (event: Event) => {
      // Never swap a pending onboarding (or an open dialog) for another one.
      if (openRef.current) return;
      const opener = (event as CustomEvent<OpenFacultyChangeDetail | null>).detail?.opener;
      returnFocusRef.current =
        opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      setMode('change');
      setOpen(true);
    };
    window.addEventListener(OPEN_FACULTY_CHANGE_EVENT, openChange);
    return () => window.removeEventListener(OPEN_FACULTY_CHANGE_EVENT, openChange);
  }, []);

  const handleConfirm = useCallback(
    (facultyId: string) => {
      writeStoredFaculty({ universityId, facultyId });
      setOpen(false);
      onSelect(facultyId);
    },
    [universityId, onSelect],
  );

  const handleClose = useCallback(() => setOpen(false), []);

  const restoreFocus = useCallback((event: Event) => {
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    if (!target?.isConnected) return;
    event.preventDefault();
    target.focus();
  }, []);

  // Without faculties there is nothing to choose: never lock the home behind
  // an empty dialog (e.g. the API failed).
  if (faculties.length === 0) return null;

  return (
    <FacultyDialog
      open={open}
      mode={mode}
      faculties={faculties}
      currentFacultyId={currentFacultyId}
      onConfirm={handleConfirm}
      onClose={handleClose}
      onCloseAutoFocus={restoreFocus}
    />
  );
}

export default FacultyPicker;
