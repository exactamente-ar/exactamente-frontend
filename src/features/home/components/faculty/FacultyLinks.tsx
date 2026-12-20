import { useId, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useFacultyLinks } from '@/features/home/hooks/useFacultyLinks';
import { useMediaQuery } from '@/features/home/hooks/useMediaQuery';
import { balanceColumns } from '@/features/home/utils/balanceColumns';
import { linkSectionLook } from '@/features/home/utils/linkSectionLook';
import type { Faculty, FacultyLinkSection } from '@/shared/services/api';

type Props = {
  faculty: Faculty | null;
};

const BLOCK_CLASS = 'mt-16 border-t border-white/10 pt-8';
const COLUMNS_CLASS = 'grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3';
const COLUMN_CLASS = 'flex min-w-0 flex-col gap-4';
const CARD_CLASS =
  'relative isolate overflow-hidden rounded-[20px] border border-white/10 bg-[#0c0c0e]';

/** Links a collapsed card shows: one less on mobile, where cards stack. */
const VISIBLE_LINKS = { mobile: 3, desktop: 4 } as const;
const DESKTOP_QUERY = '(min-width: 768px)';
const TWO_COLUMNS_QUERY = '(min-width: 640px)';
const THREE_COLUMNS_QUERY = '(min-width: 1024px)';

const VEIL =
  'linear-gradient(180deg, rgba(12,12,14,0.15) 0%, rgba(12,12,14,0.75) 45%, rgba(12,12,14,0.92) 100%)';

/**
 * The faculty links grouped by section, one illustrated card per section.
 * They sit under the subjects list: a convenience, not what people come for.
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
 * Keeps the block's place (heading and a few cards) while the links load.
 * It sits below the list, so it never pushes the subjects; it only keeps the
 * footer from jumping when they arrive.
 */
function FacultyLinksLoading() {
  return (
    <div data-testid='faculty-links-loading' aria-hidden='true' className={BLOCK_CLASS}>
      <div className='mb-2 h-6 w-40 animate-pulse rounded bg-zinc-800/60 motion-reduce:animate-none' />
      <div className='mb-6 h-4 w-72 max-w-full animate-pulse rounded bg-zinc-800/40 motion-reduce:animate-none' />
      <div className={COLUMNS_CLASS}>
        {[0, 1, 2].map((key) => (
          <div
            key={key}
            className={`${CARD_CLASS} h-56 animate-pulse bg-zinc-900/60 motion-reduce:animate-none ${
              key > 0 ? 'hidden sm:block' : ''
            } ${key > 1 ? 'sm:hidden lg:block' : ''}`}
          />
        ))}
      </div>
    </div>
  );
}

function FacultyLinksBlock({ name, sections }: { name: string; sections: FacultyLinkSection[] }) {
  const headingId = useId();
  // Mobile by default: the links only render after a client-side fetch, so
  // the real value is already known by then and nothing jumps.
  const isDesktop = useMediaQuery(DESKTOP_QUERY, false);
  const visibleCount = isDesktop ? VISIBLE_LINKS.desktop : VISIBLE_LINKS.mobile;
  const twoColumns = useMediaQuery(TWO_COLUMNS_QUERY, false);
  const threeColumns = useMediaQuery(THREE_COLUMNS_QUERY, false);
  const columnCount = threeColumns ? 3 : twoColumns ? 2 : 1;
  // Height of a card ≈ its title plus the links it shows collapsed.
  const columns = balanceColumns(
    sections,
    columnCount,
    (section) => 2 + Math.min(section.links.length, visibleCount + 1),
  );

  return (
    <section aria-labelledby={headingId} className={BLOCK_CLASS}>
      <h2 id={headingId} className='text-lg font-semibold text-foreground'>
        Links de {name}
      </h2>
      <p className='mt-1 mb-6 text-[15px] text-foreground-muted'>
        Sitios, trámites y grupos que usan los estudiantes.
      </p>
      <div className={COLUMNS_CLASS}>
        {columns.map((column, index) => (
          <div key={index} data-testid='faculty-links-column' className={COLUMN_CLASS}>
            {column.map((section) => (
              <LinkSectionCard key={section.id} section={section} visibleCount={visibleCount} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * One section as a card: a soft glow in two brand colors, a veil that
 * keeps the links readable and a large faded icon, all decorative. Long
 * sections collapse to the first few links with a toggle for the rest.
 */
function LinkSectionCard({
  section,
  visibleCount,
}: {
  section: FacultyLinkSection;
  visibleCount: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const { icon: Icon, colors } = linkSectionLook(section.name);
  const [glowA, glowB] = colors;

  const hiddenCount = Math.max(0, section.links.length - visibleCount);
  const shownLinks = expanded ? section.links : section.links.slice(0, visibleCount);

  return (
    <article className={`${CARD_CLASS} px-6.5 pt-6.5 pb-3.5`}>
      <div
        aria-hidden='true'
        // Soft radial gradients instead of a blur filter: filters on these
        // layers didn't paint in some browsers.
        className='absolute inset-0 -z-10 opacity-60'
        style={{
          background: `radial-gradient(120% 90% at 90% 0%, ${glowA} 0%, transparent 60%), radial-gradient(90% 80% at 0% 0%, ${glowB} 0%, transparent 55%)`,
        }}
      />
      <div aria-hidden='true' className='absolute inset-0 -z-10' style={{ background: VEIL }} />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -top-5 -right-7 -z-10 -rotate-12 text-white opacity-20'
      >
        <Icon size={170} strokeWidth={1.2} />
      </div>

      <h3 className='mb-3 pr-16 text-[22px] leading-tight font-bold text-white'>{section.name}</h3>
      <ul id={listId} className='-mx-3'>
        {shownLinks.map((link) => (
          <li key={link.id}>
            <a
              href={link.url}
              target='_blank'
              rel='noopener noreferrer'
              className='flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2 text-[15px] text-foreground-secondary transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white'
            >
              <span>
                {link.label} <span className='sr-only'>(pestaña nueva)</span>
              </span>
              <ArrowUpRight aria-hidden='true' className='size-4 flex-none text-foreground-muted' />
            </a>
          </li>
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button
          type='button'
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((value) => !value)}
          className='-mx-3 mt-1 flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-[15px] font-medium text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white'
        >
          {expanded ? 'Ver menos' : `Ver ${hiddenCount} más`}
        </button>
      )}
    </article>
  );
}

export default FacultyLinks;
