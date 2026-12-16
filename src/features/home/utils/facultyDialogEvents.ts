/**
 * Islands are separate React roots, so the header (or any other island) can't
 * call into the home's state directly. It asks for the change-faculty dialog
 * through this window event instead; the home's `FacultyPicker` listens to it.
 */
export const OPEN_FACULTY_CHANGE_EVENT = 'exactamente:open-faculty-change';

export function openFacultyChange(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(OPEN_FACULTY_CHANGE_EVENT));
}
