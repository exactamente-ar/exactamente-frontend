import React from 'react';
import IconDocument from '@/shared/components/icons/react/IconDocument';
import type { ResourceFetch } from '@/features/resource/types/resource';
import CardResource from './CardResource';
import CardResourceLoading from './CardResourceLoading';

interface Props {
  resources: ResourceFetch[] | null;
  type: string;
  error: string | null;
  loading: boolean;
}

const ListOfResources: React.FC<Props> = ({ resources, type, error, loading = true }) => {
  // Undated resources go in their own section: they can't be ordered by date.
  const dated = (resources ?? [])
    .filter((r) => r.examYear !== null)
    .sort((a, b) => b.examYear! - a.examYear! || (b.examMonth ?? 0) - (a.examMonth ?? 0));
  const undated = (resources ?? [])
    .filter((r) => r.examYear === null)
    .sort((a, b) => a.title.localeCompare(b.title, 'es', { numeric: true }));

  const renderCard = (resource: ResourceFetch, mostRecent: boolean) => (
    <CardResource
      key={resource.id}
      id={resource.id}
      title={resource.title}
      fileUrl={resource.fileUrl}
      type={type}
      subtype={resource.subtype}
      examYear={resource.examYear}
      examMonth={resource.examMonth}
      topic={resource.topic}
      mostRecent={mostRecent}
    />
  );

  if (loading) {
    return (
      <div className='grid grid-cols-1 gap-4 mt-4'>
        {Array.from({ length: 3 }).map((_, i) => (
          <CardResourceLoading key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className='flex flex-col items-center justify-center mt-6 text-center text-red-400'>
        <h2 className='text-xl font-bold mb-2'>Error al cargar los recursos</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className='grid grid-cols-1 gap-4 mt-4'>
      {dated.length + undated.length === 0 ? (
        <div className='flex flex-col w-full px-6 py-10 rounded-xl bg-gradient-to-br from-zinc-900/90 to-zinc-950/95 border gradient-border  overflow-hidden hover:border-zinc-700/80 text-center shadow-md'>
          <h2 className='text-xl font-semibold text-zinc-100 mb-2'>Sin resultados</h2>
          <p className='text-zinc-400 mb-4'>No se encontraron {type} disponibles.</p>
          <a
            href='/upload'
            className='mx-auto cursor-pointer flex items-center  duration-200 hover:scale-105 rounded-xl  gradient-bg gradient-border  font-bold text-white shadow-sm '
          >
            <div className='bg-black/40 m-[1px] relative inset-0 z-0 rounded-2xl gap-2 flex items-center justify-center px-5 py-3'>
              <IconDocument size={17} className='fill-foreground' />
              <span> Subir {type} </span>
            </div>
          </a>
        </div>
      ) : (
        <>
          {dated.map((resource, i) => renderCard(resource, i === 0))}

          {dated.length > 0 && undated.length > 0 && (
            <h2 className='mt-6 border-b border-zinc-800 pb-2 text-lg font-semibold text-zinc-400'>
              Sin fecha
            </h2>
          )}
          {undated.map((resource) => renderCard(resource, false))}

          <a
            href='/upload'
            className='mx-auto cursor-pointer flex items-center mt-10 duration-200 hover:scale-105 rounded-xl  gradient-bg gradient-border  font-bold text-white shadow-sm '
          >
            <div className='bg-black/40 m-[1px] relative inset-0 z-0 rounded-2xl gap-2 flex items-center justify-center px-5 py-3'>
              <IconDocument size={17} className='fill-foreground' />
              <span> Subir {type} </span>
            </div>
          </a>
        </>
      )}
    </div>
  );
};

export default ListOfResources;
