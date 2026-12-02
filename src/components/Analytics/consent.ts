export const ANALYTICS_PREFERENCE_KEY = 'ingenix.analytics-consent.v1';
export type AnalyticsDecision = 'accepted' | 'rejected';

type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function createAnalyticsPreference(getStorage: () => PreferenceStorage) {
  let temporary: AnalyticsDecision | null = null;

  return {
    read(): AnalyticsDecision | null {
      if (temporary) return temporary;
      try {
        const value = getStorage().getItem(ANALYTICS_PREFERENCE_KEY);
        return value === 'accepted' || value === 'rejected' ? value : null;
      } catch {
        return null;
      }
    },
    write(value: AnalyticsDecision) {
      try {
        getStorage().setItem(ANALYTICS_PREFERENCE_KEY, value);
        temporary = null;
      } catch {
        temporary = value;
        if (value === 'rejected') {
          // If the replacement could not be saved, remove any previous approval.
          try { getStorage().removeItem(ANALYTICS_PREFERENCE_KEY); } catch { /* Storage is unavailable. */ }
        }
      }
    },
  };
}

export const analyticsPreference = createAnalyticsPreference(() => window.localStorage);
