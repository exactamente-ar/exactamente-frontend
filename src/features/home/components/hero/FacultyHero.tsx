import { useId } from 'react';
import { ArrowLeftRight, ArrowUpRight, GraduationCap, Search } from 'lucide-react';
import { useFacultyLinks } from '@/features/home/hooks/useFacultyLinks';
import { openFacultyChange } from '@/features/home/utils/facultyDialogEvents';
import { splitFacultyName } from '@/features/home/utils/facultyName';
import type { Faculty, FacultyLinkSection } from '@/shared/services/api';

type Props = {
  faculty: Faculty | null;
  /** True while the home is still resolving which faculty to show. */
  loading: boolean;
};

/**
 * Home hero for the current faculty: image, name, description, the
 * "Cambiar de facultad" button and the faculty links grouped by section.
 * Every faculty shares the same style; the image is what tells them apart.
 */
function FacultyHero({ faculty, loading }: Props) {
  const titleId = useId();
  const sections = useFacultyLinks(faculty?.id ?? null);

  if (!faculty) {
    if (!loading) return null;
    return (
      <div
        data-testid='faculty-hero-loading'
        aria-busy='true'
        aria-label='Cargando facultad'
        className='mb-12 h-72 animate-pulse rounded-3xl border border-white/10 bg-zinc-900/60'
      />
    );
  }

  const { prefix, title } = splitFacultyName(faculty.name);

  return (
    <section aria-labelledby={titleId} className='mb-12'>
      <div className='relative isolate flex flex-col gap-5 overflow-hidden rounded-[20px] border border-white/10 bg-gradient-to-br from-zinc-800/50 to-zinc-950/95 p-5 md:flex-row md:flex-wrap md:items-center md:gap-10 md:rounded-3xl md:p-12'>
        {faculty.imageUrl && (
          <>
            <img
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
          <div className='size-28 overflow-hidden rounded-full border border-white/15 bg-[#1c1c20] md:size-56 lg:size-[280px]'>
            {faculty.imageUrl ? (
              <img src={faculty.imageUrl} alt='' className='h-full w-full object-cover' />
            ) : (
              <div
                data-testid='faculty-logo-placeholder'
                className='flex h-full w-full items-center justify-center text-foreground-muted'
              >
                <GraduationCap aria-hidden='true' className='size-1/3' strokeWidth={1.5} />
              </div>
            )}
          </div>
          <button
            type='button'
            onClick={openFacultyChange}
            aria-label={`Cambiar de facultad. Actual: ${faculty.name}`}
            className='absolute -right-1 -bottom-1 inline-flex size-11 items-center justify-center gap-2 rounded-full border border-white/25 bg-zinc-900 text-sm font-medium text-foreground transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:static md:size-auto md:min-h-11 md:border-white/15 md:bg-zinc-950/70 md:px-[18px] md:py-2.5 md:text-foreground-secondary md:hover:text-white'
          >
            <ArrowLeftRight aria-hidden='true' className='size-4' />
            <span className='hidden md:inline'>Cambiar de facultad</span>
          </button>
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
              className='gradient-bg flex rounded-xl p-px font-bold text-white duration-200 hover:scale-105'
            >
              <span className='flex flex-1 items-center justify-center gap-2 rounded-[11px] bg-black/40 px-5 py-3'>
                <Search aria-hidden='true' className='size-[18px]' />
                Explorar materias
              </span>
            </a>
            <a
              href='/upload'
              className='flex items-center justify-center rounded-xl border border-white/90 px-5 py-3 font-bold text-white duration-200 hover:scale-105'
            >
              Subir un recurso
            </a>
          </div>
        </div>
      </div>

      {sections.length > 0 && <FacultyLinks sections={sections} />}
    </section>
  );
}

function FacultyLinks({ sections }: { sections: FacultyLinkSection[] }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className='mt-7 px-1 md:mt-8 md:px-2'>
      <h2
        id={headingId}
        className='mb-4 text-[13px] font-medium tracking-widest text-foreground-muted uppercase'
      >
        Links de la facultad
      </h2>
      <div className='grid grid-cols-1 gap-[22px] md:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] md:gap-x-10 md:gap-y-2'>
        {sections.map((section) => (
          <div key={section.id} className='md:border-t md:border-white/12 md:pt-3.5'>
            <h3 className='mb-1 text-base font-semibold text-foreground md:mb-1.5'>
              {section.name}
            </h3>
            <ul>
              {section.links.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.url}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='flex min-h-11 items-center justify-between gap-2.5 border-b border-white/6 text-[15px] text-foreground-secondary transition-colors hover:text-white md:-mx-3 md:rounded-[10px] md:border-b-0 md:px-3 md:py-2.5 md:hover:bg-white/5'
                  >
                    <span>
                      {link.label} <span className='sr-only'>(se abre en una pestaña nueva)</span>
                    </span>
                    <ArrowUpRight
                      aria-hidden='true'
                      className='size-3.5 flex-none text-foreground-muted'
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export default FacultyHero;
