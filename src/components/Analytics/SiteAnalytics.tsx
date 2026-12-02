'use client';

import { useEffect, useRef } from 'react';
import { clickEvent, getGtmId, pageEvents, type AnalyticsEvent } from './events';

const gtmId = getGtmId(process.env.NEXT_PUBLIC_GTM_ID);

function pushEvent(event: AnalyticsEvent) {
  const browser = window as Window & { dataLayer?: unknown[] };
  (browser.dataLayer ??= []).push(event);
}

export function PageAnalytics({ path, categoryId, cursor }: { path: string; categoryId?: string; cursor?: string }) {
  const lastView = useRef<{ path: string; cursor?: string } | undefined>(undefined);

  useEffect(() => {
    if (!gtmId || (lastView.current?.path === path && lastView.current.cursor === cursor)) return;
    lastView.current = { path, cursor };
    pageEvents(path, window.location.origin, categoryId).forEach(pushEvent);
  }, [path, categoryId, cursor]);

  return null;
}

export default function SiteAnalytics() {
  useEffect(() => {
    function trackClick(event: MouseEvent) {
      if (event.button !== (event.type === 'auxclick' ? 1 : 0)) return;
      const link = event.target instanceof Element && event.target.closest('a[href]');
      if (!(link instanceof HTMLAnchorElement)) return;

      const page = document.querySelector<HTMLElement>('main[data-analytics-page]');
      const payload = clickEvent({
        path: page?.dataset.analyticsPage ?? '',
        selectionHref: page?.contains(link) ? link.getAttribute('href') ?? undefined : undefined,
        projectSite: link.hasAttribute('data-project-site'),
        channel: link.dataset.contactChannel,
        placement: link.closest<HTMLElement>('[data-contact-placement]')?.dataset.contactPlacement,
      });
      if (payload) pushEvent(payload);
    }

    // Capture before Next.js or the browser handles navigation; do not delay the link.
    document.addEventListener('click', trackClick, true);
    document.addEventListener('auxclick', trackClick, true);
    return () => {
      document.removeEventListener('click', trackClick, true);
      document.removeEventListener('auxclick', trackClick, true);
    };
  }, []);

  return null;
}
