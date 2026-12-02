import Image from 'next/image';
import type { ResourceRecord } from '@/src/content/adminResources';
import styles from '@/src/components/Admin/admin.module.css';
import RichArticleBody from './RichArticleBody';

export default function ContentArticle({ record, project = false }: { record: ResourceRecord; project?: boolean }) {
  const content = record.document;
  return (
    <article>
      <h1>{String(content.title)}</h1>
      <p>{String(content.description || '')}</p>
      {content.image && (
        <Image
          src={String(content.image)}
          alt={String(content.imageAlt || '')}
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
