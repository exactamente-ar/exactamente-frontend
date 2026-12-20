import { useId } from 'react';
import { GraduationCap, Search } from 'lucide-react';
import { useBrokenImage } from '@/features/home/hooks/useBrokenImage';
import { splitFacultyName } from '@/features/home/utils/facultyName';
import type { Faculty } from '@/shared/services/api';

type Props = {
  faculty: Faculty | null;
  /** True while the home is still resolving which faculty to show. */
  loading: boolean;
};

/**
 * Home hero for the current faculty: image, name, description, the
 * "Explorar materias" action. The faculty links live under the subjects list.
 * Changing faculty and uploading live in the header (faculty chip and
 * "Subir Recurso"), so the hero doesn't repeat them.
 * Every faculty shares the same style; the image is what tells them apart.
 */
function FacultyHero({ faculty, loading }: Props) {
  const titleId = useId();
  const logo = useBrokenImage(faculty?.logoUrl ?? null);

  if (!faculty) {
    if (!loading) return null;
    return (
      <div
        data-testid='faculty-hero-loading'
        aria-busy='true'
        aria-label='Cargando facultad'
        // About the height of a real hero (438px on desktop, depends on the
        // description below), so the page doesn't jump when it arrives.
        className='mb-12 h-[440px] animate-pulse rounded-[20px] border border-white/10 bg-zinc-900/60 motion-reduce:animate-none md:rounded-3xl'
      />
    );
  }

  const { prefix, title } = splitFacultyName(faculty.name);

  return (
    <section aria-labelledby={titleId} className='mb-12'>
      <div className='relative isolate flex flex-col gap-5 overflow-hidden rounded-[20px] border border-white/10 bg-gradient-to-br from-zinc-800/50 to-zinc-950/95 p-5 md:flex-row md:items-center md:gap-10 md:rounded-3xl md:p-12'>
        {faculty.imageUrl && (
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
              className='absolute inset-0 -z-10 bg-gradient-to-r from-zinc-950/95 via-zinc-950/80 to-zinc-950/40'
            />
          </>
        )}

        <div className='relative flex flex-none flex-col items-center gap-4 self-start md:order-2 md:ml-auto md:self-center'>
          {faculty.logoUrl && !logo.broken ? (
            // Logos come on a white background: a light circle with some padding
            // makes that look intentional on the dark site.
            <div className='size-28 overflow-hidden rounded-full border border-white/15 bg-white p-3 md:size-44 md:p-6 lg:size-[280px] lg:p-9'>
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
              className='flex size-28 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#1c1c20] text-foreground-muted md:size-44 lg:size-[280px]'
            >
              <GraduationCap aria-hidden='true' className='size-1/3' strokeWidth={1.5} />
            </div>
          )}
        </div>

        <div className='flex min-w-0 flex-col items-start gap-3.5 md:flex-[1_1_480px] md:gap-[18px]'>
          <div>
            {prefix && (
              <p
                aria-hidden='true'
                className='text-[15px] font-medium text-foreground-secondary md:text-lg'
              >
                {prefix}
              </p>
            )}
            <h1
              id={titleId}
              className='mt-0.5 text-4xl leading-[1.05] font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl'
            >
              {prefix && (
                <>
                  <span className='sr-only'>{prefix}</span>{' '}
                </>
              )}
              {title}
            </h1>
          </div>
          {faculty.description && (
            <p className='max-w-[620px] text-[15px] leading-relaxed text-pretty text-foreground-secondary md:text-lg'>
              {faculty.description}
            </p>
          )}
          <div className='mt-1 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3'>
            <a
              href='#materias'
              className='gradient-bg flex rounded-xl p-px font-bold text-white duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
            >
              <span className='flex flex-1 items-center justify-center gap-2 rounded-[11px] bg-black/40 px-5 py-3'>
                <Search aria-hidden='true' className='size-[18px]' />
                Explorar materias
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FacultyHero;
