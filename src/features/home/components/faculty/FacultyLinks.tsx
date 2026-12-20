import { useId } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { useFacultyLinks } from '@/features/home/hooks/useFacultyLinks';
import type { Faculty, FacultyLinkSection } from '@/shared/services/api';

type Props = {
  faculty: Faculty | null;
};

const BLOCK_CLASS = 'mt-16 border-t border-white/10 pt-8';

/**
 * The faculty links grouped by section, one dropdown menu per section. They
 * sit under the subjects list: a convenience, not what people come for.
 * Renders nothing without a faculty, without links or if they fail to load.
 */
function FacultyLinks({ faculty }: Props) {
  const sections = useFacultyLinks(faculty?.id ?? null);

  if (!faculty) return null;
  if (sections === null) return <FacultyLinksLoading />;
  if (sections.length === 0) return null;

  return <FacultyLinksBlock name={faculty.shortName || faculty.name} sections={sections} />;
}

/**
 * Keeps the block's place (heading and a row of menus) while the links load.
 * It sits below the list, so it never pushes the subjects; it only keeps the
 * footer from jumping when they arrive.
 */
function FacultyLinksLoading() {
  return (
    <div data-testid='faculty-links-loading' aria-hidden='true' className={BLOCK_CLASS}>
      <div className='mb-3 h-6 w-40 animate-pulse rounded bg-zinc-800/60 motion-reduce:animate-none' />
      <div className='flex flex-wrap gap-x-6 gap-y-1'>
        {[160, 104, 120].map((width) => (
          <div key={width} style={{ width }} className='flex h-11 items-center'>
            <div className='h-4 w-full animate-pulse rounded bg-zinc-800/60 motion-reduce:animate-none' />
          </div>
        ))}
      </div>
    </div>
  );
}

function FacultyLinksBlock({ name, sections }: { name: string; sections: FacultyLinkSection[] }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={BLOCK_CLASS}>
      <h2 id={headingId} className='mb-2 text-lg font-semibold text-foreground'>
        Links de {name}
      </h2>
      <ul className='flex flex-wrap gap-x-6 gap-y-1'>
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
 * One section as a dropdown menu of links, with a trigger that reads like a
 * link. A menu (not a select/listbox): nothing gets selected, each item is a
 * real link. The menu floats in a portal, so opening it never moves the
 * layout; `modal={false}` also skips the scroll lock, which would shift the page.
 */
function LinkSectionMenu({ section }: { section: FacultyLinkSection }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger className='flex min-h-11 cursor-pointer items-center gap-1.5 rounded px-1 text-[15px] text-foreground-secondary underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white data-[state=open]:text-white [&[data-state=open]>svg]:rotate-180'>
        {section.name}
        <ChevronDown
          aria-hidden='true'
          className='size-3.5 flex-none opacity-70 motion-safe:transition-transform motion-safe:duration-200'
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

export default FacultyLinks;
