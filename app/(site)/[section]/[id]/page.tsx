import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublicRecord, isPublicSection } from '@/src/server/publicContent';
import ContentArticle from '@/src/components/PublicContent/ContentArticle';
import PublicPage from '@/src/components/Analytics/PublicPage';
import styles from '@/src/components/Admin/admin.module.css';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ section: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section, id } = await params;
  if (!isPublicSection(section) || section === 'empresa') notFound();
  const record = await getPublicRecord(section, id);
  if (!record) notFound();
  const title = String(record.document.title);
  const description = String(record.document.description);
  return { title, description, alternates: { canonical: `/${section}/${id}` }, openGraph: { title, description }, twitter: { title, description } };
}

export default async function PublicDetail({ params }: Props) {
  const { section, id } = await params;
  if (!isPublicSection(section) || section === 'empresa') notFound();
  const record = await getPublicRecord(section, id);
  if (!record) notFound();
  return (
    <PublicPage
      path={`/${section}/${record.id}`}
      categoryId={String(record.document.categoryId || '')}
      className={styles.article}
    >
      <Link href={`/${section}`}>
        <span aria-hidden="true">← </span>
        {section === 'proyectos' ? 'Ver todos los proyectos' : 'Volver'}
      </Link>
      <ContentArticle record={record} project={section === 'proyectos'} />
    </PublicPage>
  );
}
