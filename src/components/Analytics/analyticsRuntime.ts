import { analyticsPreference } from './consent';
import type { AnalyticsEvent } from './events';

type AnalyticsHost = { dataLayer?: unknown[] };

export function createAnalyticsRuntime(getHost: () => AnalyticsHost, hasConsent: () => boolean) {
  let bootstrapped = false;
  let requested = false;

  function queue() {
    if (!hasConsent()) return;
    const layer = (getHost().dataLayer ??= []);
    if (!bootstrapped) {
      layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      bootstrapped = true;
    }
    return layer;
  }

  return {
    start(load: () => void) {
      if (requested || !queue()) return;
      requested = true;
      load();
    },
    wasRequested: () => requested,
    push(event: AnalyticsEvent) {
      const layer = queue();
      if (!layer) return false;
      layer.push(event);
      return true;
    },
  };
}

export const analyticsRuntime = createAnalyticsRuntime(
  () => window as Window & AnalyticsHost,
  () => analyticsPreference.read() === 'accepted',
);
