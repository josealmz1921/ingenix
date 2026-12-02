import type { ReactNode } from 'react';
import { PageAnalytics } from './SiteAnalytics';

type Props = {
  path: string;
  categoryId?: string;
  cursor?: string;
  className: string;
  children: ReactNode;
};

export default function PublicPage({ path, categoryId, cursor, className, children }: Props) {
  return (
    <main id="contenido" className={className} data-analytics-page={path}>
      <PageAnalytics path={path} categoryId={categoryId} cursor={cursor} />
      {children}
    </main>
  );
}
