'use client';

import { useEffect, useRef } from 'react';
import { clickEvent, pageEvents } from './events';
import { analyticsRuntime } from './analyticsRuntime';
import { useAnalyticsConsent } from './SiteConsent';

export function PageAnalytics({ path, categoryId, cursor }: { path: string; categoryId?: string; cursor?: string }) {
  const accepted = useAnalyticsConsent();
  const lastView = useRef<{ path: string; cursor?: string } | undefined>(undefined);

  useEffect(() => {
    if (!accepted || (lastView.current?.path === path && lastView.current.cursor === cursor)) return;
    const [view, ...details] = pageEvents(path, window.location.origin, categoryId);
    if (view && analyticsRuntime.push(view)) {
      lastView.current = { path, cursor };
      details.forEach(analyticsRuntime.push);
    }
  }, [accepted, path, categoryId, cursor]);

  return null;
}

export default function SiteAnalytics({ gtmId }: { gtmId: string }) {
  const accepted = useAnalyticsConsent();

  useEffect(() => {
    if (!accepted) return;

    analyticsRuntime.start(() => {
      const script = document.createElement('script');
      script.id = 'gtm-container';
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtm.js?id=${gtmId}`;
      document.head.append(script);
    });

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
      if (payload) analyticsRuntime.push(payload);
    }

    // Capture before Next.js or the browser handles navigation; do not delay the link.
    document.addEventListener('click', trackClick, true);
    document.addEventListener('auxclick', trackClick, true);
    return () => {
      document.removeEventListener('click', trackClick, true);
      document.removeEventListener('auxclick', trackClick, true);
    };
  }, [accepted, gtmId]);

  return null;
}
