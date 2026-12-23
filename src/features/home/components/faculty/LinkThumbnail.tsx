import { FileText, Folder, Globe, MapPin, MessageCircle, Play } from 'lucide-react';
import { useBrokenImage } from '@/features/home/hooks/useBrokenImage';
import { linkKind, type LinkKind } from '@/features/home/utils/linkKind';

const KINDS: Record<LinkKind, { Icon: typeof Globe; className: string }> = {
  whatsapp: { Icon: MessageCircle, className: 'bg-emerald-950 text-emerald-400' },
  drive: { Icon: Folder, className: 'bg-blue-950 text-blue-400' },
  document: { Icon: FileText, className: 'bg-violet-950 text-violet-300' },
  map: { Icon: MapPin, className: 'bg-orange-950 text-orange-300' },
  video: { Icon: Play, className: 'bg-red-950 text-red-300' },
  web: { Icon: Globe, className: 'bg-zinc-800 text-zinc-200' },
};

type Props = { facultyId: string; linkId: string; url: string };

/**
 * The square beside a link: the preview image of its page, over the icon of
 * its type. The icon stays when the page has no image or it fails to load.
 */
function LinkThumbnail({ facultyId, linkId, url }: Props) {
  const src = `/api/link-preview?${new URLSearchParams({ faculty: facultyId, link: linkId })}`;
  const image = useBrokenImage(src);
  const kind = linkKind(url);
  const { Icon, className } = KINDS[kind];

  return (
    <span
      aria-hidden='true'
      data-kind={kind}
      className={`relative grid size-12 flex-none place-items-center overflow-hidden rounded-2xl ${className}`}
    >
      <Icon className='size-[22px]' strokeWidth={1.8} />
      {!image.broken && (
        <img
          src={src}
          alt=''
          loading='lazy'
          referrerPolicy='no-referrer'
          onError={image.onError}
          className='absolute inset-0 h-full w-full object-cover'
        />
      )}
    </span>
  );
}

export default LinkThumbnail;
