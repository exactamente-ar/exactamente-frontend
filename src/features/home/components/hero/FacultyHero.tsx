import { useId } from 'react';
import { ArrowLeftRight, ArrowUpRight, ChevronDown, GraduationCap, Search } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { useBrokenImage } from '@/features/home/hooks/useBrokenImage';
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
          <button
            type='button'
            onClick={(event) => openFacultyChange(event.currentTarget)}
            // Icon-only on mobile. The h1 already names the current faculty.
            aria-label='Cambiar de facultad'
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
              className='gradient-bg flex rounded-xl p-px font-bold text-white duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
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

      {sections === null ? (
        <FacultyLinksLoading />
      ) : (
        sections.length > 0 && <FacultyLinks sections={sections} />
      )}
    </section>
  );
}

/**
 * Keeps the links block's place (heading and a row of menus) while they load,
 * so the page doesn't jump when they arrive. Most faculties have links.
 */
function FacultyLinksLoading() {
  return (
    <div
      data-testid='faculty-links-loading'
      aria-hidden='true'
      className='mt-7 px-1 md:mt-8 md:px-2'
    >
      <div className='mb-4 h-5 w-28 animate-pulse rounded bg-zinc-800/60 motion-reduce:animate-none' />
      <div className='flex flex-wrap gap-2 md:gap-3'>
        {[160, 104, 120].map((width) => (
          <div
            key={width}
            style={{ width }}
            className='h-11 animate-pulse rounded-xl border border-white/5 bg-zinc-900/60 motion-reduce:animate-none'
          />
        ))}
      </div>
    </div>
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
        Links útiles
      </h2>
      <ul className='flex flex-wrap gap-2 md:gap-3'>
        {sections.map((section) => (
          <li key={section.id}>
            <LinkSectionMenu section={section} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * One section as a dropdown menu of links, styled like the upload selects.
 * A menu (not a select/listbox): nothing gets selected, each item is a real
 * link. The menu floats in a portal, so opening it never moves the layout;
 * `modal={false}` also skips the scroll lock, which would shift the page.
 */
function LinkSectionMenu({ section }: { section: FacultyLinkSection }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger className='search-gradient-border flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-primary/30 bg-black/20 px-4 py-2.5 font-bold text-foreground-secondary transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white data-[state=open]:text-white [&[data-state=open]>svg]:rotate-180'>
        {section.name}
        <ChevronDown
          aria-hidden='true'
          className='size-4 flex-none opacity-60 motion-safe:transition-transform motion-safe:duration-200'
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='start'
        collisionPadding={12}
        className='max-h-72 w-max max-w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-zinc-700 bg-zinc-900 p-1 motion-reduce:animate-none'
      >
        {section.links.map((link) => (
          <DropdownMenuItem key={link.id} asChild>
            <a
              href={link.url}
              target='_blank'
              rel='noopener noreferrer'
              className='flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-[15px] text-foreground-secondary underline-offset-4 hover:underline focus:bg-zinc-700/60 focus:text-white focus:underline'
            >
              <span>
                {link.label} <span className='sr-only'>(pestaña nueva)</span>
              </span>
              <ArrowUpRight aria-hidden='true' className='flex-none text-foreground-muted' />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default FacultyHero;
