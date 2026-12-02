const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const createLoader = require('./load-ts.cjs');

const load = createLoader();
const { ANALYTICS_PREFERENCE_KEY, createAnalyticsPreference } = load('src/components/Analytics/consent.ts');
const { createAnalyticsRuntime } = load('src/components/Analytics/analyticsRuntime.ts');
const { pageEvents, clickEvent } = load('src/components/Analytics/events.ts');

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test('only explicit and valid analytics preferences persist across documents', () => {
  const storage = memoryStorage();
  storage.setItem(ANALYTICS_PREFERENCE_KEY, 'unsupported');
  const preference = createAnalyticsPreference(() => storage);
  assert.equal(preference.read(), null);

  preference.write('accepted');
  assert.equal(createAnalyticsPreference(() => storage).read(), 'accepted');
  preference.write('rejected');
  assert.equal(createAnalyticsPreference(() => storage).read(), 'rejected');
});

test('storage failure cannot default to approval, and withdrawal clears an older approval if possible', () => {
  const blocked = createAnalyticsPreference(() => { throw new Error('Storage unavailable'); });
  assert.equal(blocked.read(), null);
  blocked.write('rejected');
  assert.equal(blocked.read(), 'rejected');

  const storage = memoryStorage();
  storage.setItem(ANALYTICS_PREFERENCE_KEY, 'accepted');
  const preference = createAnalyticsPreference(() => ({
    ...storage,
    setItem: () => { throw new Error('Cannot store replacement'); },
  }));
  preference.write('rejected');
  assert.equal(preference.read(), 'rejected');
  assert.equal(storage.getItem(ANALYTICS_PREFERENCE_KEY), null);
});

test('GTM and events remain off until consent; only post-consent events enter the data layer', () => {
  const storage = memoryStorage();
  const preference = createAnalyticsPreference(() => storage);
  const host = {};
  let loadCount = 0;
  const runtime = createAnalyticsRuntime(() => host, () => preference.read() === 'accepted');
  const scriptRequest = () => {
    loadCount++;
    assert.equal(host.dataLayer[0].event, 'gtm.js');
  };
  const rejectedClick = clickEvent({ path: '/', placement: 'footer', channel: 'phone' });
  const [blogView] = pageEvents('/blog', 'https://ingenix.example');

  runtime.start(scriptRequest);
  assert.equal(runtime.push(rejectedClick), false);
  preference.write('rejected');
  runtime.start(scriptRequest);
  assert.equal(host.dataLayer, undefined);
  assert.equal(loadCount, 0);

  preference.write('accepted');
  assert.equal(runtime.push(blogView), true);
  runtime.start(scriptRequest);
  runtime.start(scriptRequest);
  assert.equal(loadCount, 1);
  assert.deepEqual(host.dataLayer.map(({ event }) => event), ['gtm.js', 'page_view']);
  assert.equal(host.dataLayer[1].page_path, '/blog');

  preference.write('rejected');
  assert.equal(runtime.wasRequested(), true);
  assert.equal(runtime.push(rejectedClick), false);
  assert.equal(host.dataLayer.length, 2);

  const freshHost = {};
  const afterWithdrawal = createAnalyticsRuntime(() => freshHost, () => preference.read() === 'accepted');
  afterWithdrawal.start(scriptRequest);
  assert.equal(afterWithdrawal.push(blogView), false);
  assert.equal(freshHost.dataLayer, undefined);
  assert.equal(loadCount, 1);
});

test('server markup never initializes a GTM container before reading browser consent', () => {
  const load = createLoader({
    'next/font/google': {
      Asap: () => ({ variable: 'asap' }),
      DM_Sans: () => ({ variable: 'dm-sans' }),
    },
    '@/src/components/Layout': { __esModule: true, default: ({ children }) => children },
  });
  const { default: SiteLayout } = load('app/(site)/layout.tsx');
  const { CookiePreferencesButton } = load('src/components/Analytics/SiteConsent.tsx');
  const previous = process.env.NEXT_PUBLIC_GTM_ID;
  try {
    process.env.NEXT_PUBLIC_GTM_ID = 'GTM-TEST1';
    const markup = renderToStaticMarkup(
      React.createElement(SiteLayout, { children: React.createElement(CookiePreferencesButton) }),
    );
    assert.match(markup, /Preferencias de cookies/);
    assert.doesNotMatch(markup, /gtm\.js|<script|GTM-TEST1/);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_GTM_ID;
    else process.env.NEXT_PUBLIC_GTM_ID = previous;
  }
});
