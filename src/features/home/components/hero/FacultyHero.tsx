import { useEffect, useId, useRef, type ReactNode } from 'react';
import { ChevronDown, GraduationCap } from 'lucide-react';
import { useBrokenImage } from '@/features/home/hooks/useBrokenImage';
import { splitFacultyName } from '@/features/home/utils/facultyName';
import { openFacultyChange } from '@/features/home/utils/facultyDialogEvents';
import { publishHeroInView } from '@/features/home/utils/heroVisibility';
import type { Faculty } from '@/shared/services/api';

type Props = {
  faculty: Faculty | null;
  /** True while the home is still resolving which faculty to show. */
  loading: boolean;
  /** The search and filters, shown inside the card under the faculty name. */
  children?: ReactNode;
};

/**
 * Compact home hero: a small faculty logo beside its name, and right under it
 * whatever the home puts first (the subject search and filters). The search
 * never waits for the faculty: while it loads only the name is a placeholder,
 * and without a faculty the card holds just the search.
 * Its only action is changing faculty, in the top right corner: uploading
 * lives in the header.
 * Every faculty shares the same style; the image is what tells them apart.
 */
function FacultyHero({ faculty, loading, children }: Props) {
  const titleId = useId();
  const Wrapper = faculty ? 'section' : 'div';

  return (
    <Wrapper aria-labelledby={faculty ? titleId : undefined} className='mb-3 md:mb-4'>
      <div className='relative isolate flex flex-col gap-6 overflow-hidden rounded-[20px] border border-white/10 bg-gradient-to-br from-zinc-800/50 to-zinc-950/95 px-6.5 py-5 md:gap-7 md:rounded-3xl md:pt-10 md:pb-8'>
        {faculty?.imageUrl && (
          <>
            <img
              data-testid='faculty-hero-background'
              src={faculty.imageUrl}
              alt=''
              aria-hidden='true'
              className='absolute inset-0 -z-20 h-full w-full object-cover opacity-30'
            />
            <div
              aria-hidden='true'
              className='absolute inset-0 -z-10 bg-gradient-to-r from-zinc-950/95 via-zinc-950/85 to-zinc-950/60'
            />
          </>
        )}

        {faculty ? (
          // On mobile the button takes its own row so it never squeezes the name.
          <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-5'>
            <button
              type='button'
              onClick={(event) => openFacultyChange(event.currentTarget)}
              className='inline-flex min-h-9 flex-none cursor-pointer items-center gap-1.5 self-end rounded-full border border-white/15 bg-white/5 py-1 pr-3 pl-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:order-last md:self-start md:text-sm'
            >
              Cambiar de facultad
              <ChevronDown aria-hidden='true' className='size-3.5' strokeWidth={2.2} />
            </button>
            <FacultyTitle faculty={faculty} titleId={titleId} />
          </div>
        ) : (
          loading && <FacultyTitleLoading />
        )}

        {children}
      </div>
    </Wrapper>
  );
}

/**
 * Tells the header chip whether the faculty title is on screen, so the chip
 * only shows once the user scrolls past it. Without IntersectionObserver it
 * never claims the screen and the chip stays visible.
 */
function useHeroInViewReporter() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      publishHeroInView(false);
      return () => publishHeroInView(null);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) publishHeroInView(entry.isIntersecting);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      publishHeroInView(null);
    };
  }, []);
  return ref;
}

const LOGO_SIZE = 'size-12 flex-none rounded-full md:size-16';

function FacultyTitle({ faculty, titleId }: { faculty: Faculty; titleId: string }) {
  const logo = useBrokenImage(faculty.logoUrl);
  const { prefix, title } = splitFacultyName(faculty.name);
  const ref = useHeroInViewReporter();

  return (
    <div ref={ref} className='flex items-center gap-4 md:gap-5'>
      {faculty.logoUrl && !logo.broken ? (
        // Logos come on a white background: a light circle with some padding
        // makes that look intentional on the dark site.
        <div className={`${LOGO_SIZE} overflow-hidden bg-white p-1.5 md:p-2`}>
          <img
            data-testid='faculty-logo'
            src={faculty.logoUrl}
            alt=''
            onError={logo.onError}
            className='h-full w-full object-contain'
          />
        </div>
      ) : (
        <div
          data-testid='faculty-logo-placeholder'
          className={`${LOGO_SIZE} flex items-center justify-center border border-white/15 bg-zinc-900 text-foreground-muted`}
        >
          <GraduationCap aria-hidden='true' className='size-1/2' strokeWidth={1.5} />
        </div>
      )}

      <div className='min-w-0'>
        {prefix && (
          <p
            aria-hidden='true'
            className='text-[15px] font-medium text-foreground-secondary md:text-base'
          >
            {prefix}
          </p>
        )}
        <h1
          id={titleId}
          className='mt-0.5 text-[32px] leading-[1.05] font-bold tracking-tight text-balance break-words text-foreground md:text-[44px]'
        >
          {prefix && (
            <>
              <span className='sr-only'>{prefix}</span>{' '}
            </>
          )}
          {title}
        </h1>
      </div>
    </div>
  );
}

/**
 * Same shape as FacultyTitle (logo, a prefix line and a one-line name), so
 * the search below doesn't move when the faculty arrives.
 */
function FacultyTitleLoading() {
  // Same shimmer as the subject card skeletons.
  const shimmer =
    'shimmer bg-gradient-to-r from-zinc-800 via-zinc-700 to-zinc-800 motion-reduce:animate-none';
  return (
    <div
      data-testid='faculty-hero-loading'
      aria-busy='true'
      aria-label='Cargando facultad'
      className='flex animate-pulse flex-col gap-3 motion-reduce:animate-none md:flex-row'
    >
      {/* Keeps the row the change-faculty button takes on mobile. */}
      <div className='h-9 md:hidden' />
      <div className='flex items-center gap-4 md:gap-5'>
        <div className={`${LOGO_SIZE} ${shimmer}`} />
        <div className='flex flex-col'>
          <div className='flex h-[22px] items-center md:h-6'>
            <div className={`h-3.5 w-24 rounded ${shimmer}`} />
          </div>
          {/* The row is as tall as the name; the bar, as tall as its letters. */}
          <div className='mt-0.5 flex h-[34px] items-center md:h-[46px]'>
            <div className={`h-6 w-52 rounded-lg md:h-8 md:w-80 ${shimmer}`} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default FacultyHero;
