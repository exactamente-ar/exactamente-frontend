/**
 * Islands are separate React roots, so the header (or any other island) can't
 * call into the home's state directly. It asks for the change-faculty dialog
 * through this window event instead; the home's `FacultyPicker` listens to it.
 */
export const OPEN_FACULTY_CHANGE_EVENT = 'exactamente:open-faculty-change';

export type OpenFacultyChangeDetail = {
  /** Gets the focus back when the dialog closes. */
  opener: HTMLElement | null;
};

/**
 * Pass the control that opens the dialog: Safari doesn't focus a button on
 * click, so the focused element can't be trusted to be the opener.
 */
export function openFacultyChange(opener: HTMLElement | null = null): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<OpenFacultyChangeDetail>(OPEN_FACULTY_CHANGE_EVENT, { detail: { opener } }),
  );
}
