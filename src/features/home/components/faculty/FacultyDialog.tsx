import { useId, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Check, X } from 'lucide-react';
import {
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { cn } from '@/shared/lib/utils';
import { splitFacultyName } from '@/features/home/utils/facultyName';
import { useBrokenImage } from '@/features/home/hooks/useBrokenImage';
import type { Faculty } from '@/shared/services/api';

/**
 * The faculty's logo, as in the hero (logos come on white, so a white tile),
 * or its initials when it has none or the logo fails to load.
 */
function FacultyAvatar({ faculty }: { faculty: Faculty }) {
  const logo = useBrokenImage(faculty.logoUrl);
  if (faculty.logoUrl && !logo.broken) {
    return (
      <span
        aria-hidden='true'
        className='grid size-11 flex-none place-items-center overflow-hidden rounded-[10px] bg-white p-1'
      >
        <img
          src={faculty.logoUrl}
          alt=''
          onError={logo.onError}
          className='h-full w-full object-contain'
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden='true'
      className='grid size-11 flex-none place-items-center rounded-[10px] border border-white/14 bg-white/6 text-[15px] font-bold tracking-wide'
    >
      {faculty.shortName.slice(0, 2).toUpperCase()}
    </span>
  );
}

export type FacultyDialogMode = 'onboarding' | 'change';

type Props = {
  open: boolean;
  mode: FacultyDialogMode;
  faculties: Faculty[];
  /** Faculty currently applied to the home. Required in `change` mode. */
  currentFacultyId?: string;
  onConfirm: (facultyId: string) => void;
  /** Only used in `change` mode: the onboarding can't be dismissed. */
  onClose?: () => void;
  /** Lets the opener decide where focus goes once the dialog closes. */
  onCloseAutoFocus?: (event: Event) => void;
};

const preventDefault = (event: Event) => event.preventDefault();

/**
 * Faculty chooser, shared by the first-visit onboarding and the
 * "Cambiar de facultad" flow. A centered modal on desktop and a bottom sheet
 * on mobile. In `onboarding` mode it can't be dismissed (no X, Escape or click
 * outside): the user has to pick a faculty to use the home.
 */
function FacultyDialog({
  open,
  mode,
  faculties,
  currentFacultyId,
  onConfirm,
  onClose,
  onCloseAutoFocus,
}: Props) {
  const isOnboarding = mode === 'onboarding';
  const contentRef = useRef<HTMLDivElement>(null);

  // Start on the selected option (the current faculty in `change` mode)
  // instead of the close button, so keyboard users land on the choice.
  const focusSelectedOption = (event: Event) => {
    const content = contentRef.current;
    const option =
      content?.querySelector<HTMLInputElement>('input[type="radio"]:checked') ??
      content?.querySelector<HTMLInputElement>('input[type="radio"]');
    if (!option) return;
    event.preventDefault();
    option.focus();
  };

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !isOnboarding) onClose?.();
      }}
    >
      <DialogPortal>
        <DialogOverlay className='bg-black/65 backdrop-blur-[3px]' />
        <DialogPrimitive.Content
          ref={contentRef}
          aria-modal='true'
          onOpenAutoFocus={focusSelectedOption}
          onCloseAutoFocus={onCloseAutoFocus}
          onEscapeKeyDown={isOnboarding ? preventDefault : undefined}
          onPointerDownOutside={isOnboarding ? preventDefault : undefined}
          onInteractOutside={isOnboarding ? preventDefault : undefined}
          className={cn(
            'fixed inset-x-0 bottom-0 top-16 z-[70] flex flex-col overflow-hidden rounded-t-3xl border border-b-0 border-white/12 bg-linear-170 from-zinc-900 to-[#0c0c0d] text-foreground shadow-2xl outline-none',
            'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[calc(100dvh-2rem)] sm:w-[560px] sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[20px] sm:border-b sm:bg-linear-160',
          )}
        >
          <FacultyDialogBody
            mode={mode}
            faculties={faculties}
            currentFacultyId={currentFacultyId}
            onConfirm={onConfirm}
            onClose={onClose}
          />
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}

type BodyProps = Omit<Props, 'open' | 'onCloseAutoFocus'>;

// Lives inside Content so it unmounts on close: every opening starts from a
// fresh selection.
function FacultyDialogBody({ mode, faculties, currentFacultyId, onConfirm, onClose }: BodyProps) {
  const isOnboarding = mode === 'onboarding';
  const groupName = useId();
  const [selectedId, setSelectedId] = useState(isOnboarding ? '' : (currentFacultyId ?? ''));

  const selected = faculties.find((f) => f.id === selectedId);
  const isCurrentSelected = !isOnboarding && selectedId === currentFacultyId;
  const canConfirm = Boolean(selected) && !isCurrentSelected;

  // The title already asks for a faculty: the button doesn't repeat it.
  const confirmLabel = isOnboarding
    ? selected
      ? `Continuar con ${selected.shortName}`
      : 'Continuar'
    : canConfirm
      ? `Cambiar a ${selected!.shortName}`
      : 'Cambiar';

  return (
    <>
      <div className='flex flex-1 flex-col gap-6 overflow-y-auto px-5 pb-3 pt-7 sm:px-8 sm:pt-8'>
        <div className='flex items-start gap-4'>
          <div className='flex flex-1 flex-col gap-2'>
            {/* In `change` mode the "Actual" badge already says which one is current. */}
            {isOnboarding && (
              <span className='text-xs font-medium uppercase tracking-widest text-foreground-muted'>
                Te damos la bienvenida
              </span>
            )}
            <DialogTitle className='text-[26px] font-bold leading-tight tracking-normal sm:text-3xl'>
              {isOnboarding ? (
                <>
                  ¿En qué facultad <span className='gradient-text'>estudiás</span>?
                </>
              ) : (
                <>
                  Cambiar de <span className='gradient-text'>facultad</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription className='text-[15px] leading-relaxed text-foreground-secondary'>
              {isOnboarding
                ? 'Te mostramos sus materias. Podés cambiarla cuando quieras.'
                : 'Vas a ver sus materias y links.'}
            </DialogDescription>
          </div>
          {!isOnboarding && (
            <DialogPrimitive.Close
              aria-label='Cerrar'
              className='-mr-2 -mt-2 grid size-11 flex-none cursor-pointer place-items-center rounded-xl text-foreground-secondary transition-colors hover:bg-white/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground'
            >
              <X className='size-[18px]' aria-hidden='true' />
            </DialogPrimitive.Close>
          )}
        </div>

        <fieldset className='flex flex-col gap-2'>
          <legend className='sr-only'>Facultades</legend>
          {faculties.map((faculty) => {
            const checked = faculty.id === selectedId;
            const isCurrent = !isOnboarding && faculty.id === currentFacultyId;
            return (
              <label
                key={faculty.id}
                className={cn(
                  'flex min-h-16 w-full cursor-pointer items-center gap-3.5 rounded-[14px] border p-2.5 pr-4 transition-colors',
                  'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-foreground',
                  checked
                    ? 'border-white/70 bg-white/8'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/25',
                )}
              >
                <input
                  type='radio'
                  name={groupName}
                  value={faculty.id}
                  checked={checked}
                  onChange={() => setSelectedId(faculty.id)}
                  className='sr-only'
                />
                <FacultyAvatar faculty={faculty} />
                <span className='flex flex-1 flex-wrap items-center gap-2 text-left text-base font-semibold'>
                  {/* The dialog is about faculties: "Facultad de" would repeat on every row. */}
                  {splitFacultyName(faculty.name).title}
                  {isCurrent && (
                    <span className='rounded-full border border-white/24 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-foreground-secondary'>
                      Actual
                    </span>
                  )}
                </span>
                <span
                  aria-hidden='true'
                  className={cn(
                    'grid size-[22px] flex-none place-items-center rounded-full border',
                    checked ? 'border-foreground bg-foreground' : 'border-white/30',
                  )}
                >
                  {checked && (
                    <Check className='size-3 text-primary-foreground' strokeWidth={3.5} />
                  )}
                </span>
              </label>
            );
          })}
        </fieldset>
      </div>

      <div className='flex items-center justify-between gap-4 border-t border-white/8 bg-[#0c0c0d] px-5 pb-7 pt-3.5 sm:border-0 sm:bg-transparent sm:px-8 sm:pb-8 sm:pt-3'>
        {isOnboarding ? (
          <span className='hidden text-[13px] text-foreground-muted sm:block'>
            Te lo preguntamos una sola vez
          </span>
        ) : (
          <span className='hidden sm:block' />
        )}
        <div className='flex w-full gap-2.5 sm:w-auto'>
          {!isOnboarding && (
            <button
              type='button'
              onClick={onClose}
              className='min-h-12 flex-1 cursor-pointer rounded-xl border border-white/24 px-5 text-[15px] font-semibold transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground sm:flex-none'
            >
              Cancelar
            </button>
          )}
          <button
            type='button'
            disabled={!canConfirm}
            onClick={() => canConfirm && onConfirm(selectedId)}
            className='min-h-12 flex-1 cursor-pointer rounded-xl bg-foreground px-5 text-[15px] font-bold text-primary-foreground transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:bg-white/12 disabled:text-foreground-muted sm:flex-none'
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
}

export default FacultyDialog;
