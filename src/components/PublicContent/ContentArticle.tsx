import Image from 'next/image';
import type { ResourceRecord } from '@/src/content/adminResources';
import { getProjectGallery } from '@/src/content/projectGallery';
import styles from '@/src/components/Admin/admin.module.css';
import Carousel from '@/src/components/Carousel/Carousel';
import RichArticleBody from './RichArticleBody';

export default function ContentArticle({ record, project = false }: { record: ResourceRecord; project?: boolean }) {
  const content = record.document;
  const images = project
    ? getProjectGallery(content)
    : content.image ? [{ src: String(content.image), alt: String(content.imageAlt || '') }] : [];
  const [firstImage] = images;
  return (
    <article>
      <h1>{String(content.title)}</h1>
      <p>{String(content.description || '')}</p>
      {images.length > 1 && (
        <section aria-label="Galería del proyecto" aria-roledescription="carrusel">
          <Carousel infinite={false}>
            {images.map(({ src, alt }) => (
              <Image
                key={src}
                src={src}
                alt={alt}
                width={1200}
                height={630}
                sizes="(max-width: 900px) calc(100vw - 56px), 844px"
                className={styles.galleryImage}
              />
            ))}
          </Carousel>
        </section>
      )}
      {images.length === 1 && firstImage && (
        <Image
          src={firstImage.src}
          alt={firstImage.alt}
          width={1200}
          height={630}
          className={styles.publicImage}
        />
      )}
      {content.richBody ? (
        <RichArticleBody body={content.richBody} />
      ) : (
        content.body && (
          <p>{String(content.body)}</p>
        )
      )}
      {content.email && (
        <p data-contact-placement="detail">
          <a href={`mailto:${content.email}`} data-contact-channel="email">{String(content.email)}</a>
        </p>
      )}
      {content.url && (
        <p>
          <a
            href={String(content.url)}
            target="_blank"
            rel="noopener noreferrer"
            data-project-site={project ? '' : undefined}
          >
            Visitar sitio ↗
          </a>
        </p>
      )}
    </article>
  );
}
