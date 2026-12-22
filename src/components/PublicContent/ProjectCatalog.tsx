import { ArrowRightIcon, PhotoIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import Link from 'next/link';
import PublicPage from '@/src/components/Analytics/PublicPage';
import type { ResourceRecord } from '@/src/content/adminResources';
import { getProjectGallery } from '@/src/content/projectGallery';
import styles from './ProjectCatalog.module.css';

type Props = {
  records: ResourceRecord[];
  cursor: string;
  next: string | null;
};

export default function ProjectCatalog({ records, cursor, next }: Props) {
  return (
    <PublicPage path="/proyectos" cursor={cursor} className={styles.catalog}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Portafolio Ingenix</p>
        <h1>Proyectos</h1>
        <p className={styles.intro}>
          Conoce los proyectos que hemos realizado y explora los detalles de cada trabajo.
        </p>
      </header>

      {records.length > 0 ? (
        <ul className={styles.grid} role="list">
          {records.map(({ id, document }) => {
            const cover = getProjectGallery(document)[0];
            const title = String(document.title);

            return (
              <li key={id}>
                <Link
                  href={`/proyectos/${id}`}
                  className={styles.card}
                  aria-labelledby={`proyecto-${id}`}
                >
                  <div className={styles.cover}>
                    {cover ? (
                      <Image
                        src={cover.src}
                        alt={cover.alt}
                        fill
                        sizes="(max-width: 700px) calc(100vw - 32px), (max-width: 1200px) calc(50vw - 44px), 556px"
                      />
                    ) : (
                      <PhotoIcon aria-hidden="true" />
                    )}
                  </div>
                  <div className={styles.cardBody}>
                    <h2 id={`proyecto-${id}`}>{title}</h2>
                    <p>{String(document.description)}</p>
                    <span className={styles.cardAction} aria-hidden="true">
                      Ver proyecto <ArrowRightIcon />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.empty}>
          {cursor
            ? 'No hay más proyectos para mostrar.'
            : 'Próximamente compartiremos nuestros proyectos aquí.'}
        </p>
      )}

      {(cursor || next) && (
        <nav aria-label="Páginas de proyectos" className={styles.pagination}>
          {cursor && (
            <Link href="/proyectos">Primera página</Link>
          )}
          {next && (
            <Link href={`/proyectos?after=${encodeURIComponent(next)}`}>
              Siguiente página <ArrowRightIcon aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}
    </PublicPage>
  );
}
