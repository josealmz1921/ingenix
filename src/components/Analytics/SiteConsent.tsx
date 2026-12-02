'use client';

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { analyticsPreference, ANALYTICS_PREFERENCE_KEY, type AnalyticsDecision } from './consent';
import { analyticsRuntime } from './analyticsRuntime';
import styles from './SiteConsent.module.css';

const PREFERENCES_BUTTON = 'analytics-preferences-button';
const PREFERENCES_PANEL = 'analytics-preferences';
const PREFERENCE_CHANGED = 'ingenix:analytics-consent';

type ConsentContext = {
  enabled: boolean;
  accepted: boolean;
  open: () => void;
  expanded: boolean;
};

const Consent = createContext<ConsentContext>({
  enabled: false,
  accepted: false,
  open: () => {},
  expanded: false,
});

function subscribe(onChange: () => void) {
  function syncExternalPreference() {
    if (analyticsRuntime.wasRequested() && analyticsPreference.read() !== 'accepted') {
      window.location.reload();
    }
    onChange();
  }

  function syncStorage(event: StorageEvent) {
    if (event.key === ANALYTICS_PREFERENCE_KEY || event.key === null) syncExternalPreference();
  }

  window.addEventListener('storage', syncStorage);
  window.addEventListener('pageshow', syncExternalPreference);
  window.addEventListener(PREFERENCE_CHANGED, onChange);
  return () => {
    window.removeEventListener('storage', syncStorage);
    window.removeEventListener('pageshow', syncExternalPreference);
    window.removeEventListener(PREFERENCE_CHANGED, onChange);
  };
}

const serverPreference = () => undefined;

export function useAnalyticsConsent() {
  return useContext(Consent).accepted;
}

export function CookiePreferencesButton() {
  const { enabled, open, expanded } = useContext(Consent);
  if (!enabled) return null;

  return (
    <button
      type="button"
      id={PREFERENCES_BUTTON}
      className={styles.preferences}
      aria-expanded={expanded}
      aria-controls={expanded ? PREFERENCES_PANEL : undefined}
      onClick={open}
    >
      Preferencias de cookies
    </button>
  );
}

export default function SiteConsent({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const decision = useSyncExternalStore(subscribe, analyticsPreference.read, serverPreference);
  const [reopened, setReopened] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const expanded = enabled && (reopened || decision === null);

  useEffect(() => {
    if (reopened) heading.current?.focus();
  }, [reopened]);

  function close() {
    setReopened(false);
    if (reopened) document.getElementById(PREFERENCES_BUTTON)?.focus();
  }

  function choose(value: AnalyticsDecision) {
    analyticsPreference.write(value);
    window.dispatchEvent(new Event(PREFERENCE_CHANGED));
    close();

    // Removing a script element cannot stop tags that already ran. A fresh
    // document keeps the container entirely unloaded after withdrawal.
    if (value === 'rejected' && analyticsRuntime.wasRequested()) window.location.reload();
  }

  return (
    <Consent.Provider value={{
      enabled,
      accepted: enabled && decision === 'accepted',
      open: () => setReopened(true),
      expanded,
    }}>
      {children}
      {expanded && (
        <section
          id={PREFERENCES_PANEL}
          aria-labelledby="analytics-preferences-title"
          className={styles.banner}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && reopened && decision) close();
          }}
        >
          <div>
            <h2 id="analytics-preferences-title" ref={heading} tabIndex={-1}>Cookies de analítica</h2>
            <p>
              Usamos Google Analytics para entender cómo se usa el sitio. La analítica es opcional:
              puedes rechazarla y seguir navegando normalmente. Puedes cambiar tu elección en el pie de página.
            </p>
            {reopened && decision && (
              <p>Preferencia actual: {decision === 'accepted' ? 'analítica aceptada' : 'analítica rechazada'}.</p>
            )}
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={() => choose('rejected')}>Rechazar analítica</button>
            <button type="button" onClick={() => choose('accepted')}>Aceptar analítica</button>
            {reopened && decision && (
              <button type="button" onClick={close} className={styles.close}>Cerrar</button>
            )}
          </div>
        </section>
      )}
    </Consent.Provider>
  );
}
