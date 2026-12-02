const { test } = require('node:test');
const assert = require('node:assert/strict');
const createLoader = require('./load-ts.cjs');

const { getGtmId, pageEvents, clickEvent } = createLoader()('src/components/Analytics/events.ts');
const origin = 'https://ingenix.example';

test('GTM requires a valid container ID', () => {
  assert.equal(getGtmId('GTM-ABC123'), 'GTM-ABC123');
  for (const value of [undefined, '', 'G-ABC123', 'GTM-ABC&foo=bar', 'GTM-ABC\nx']) {
    assert.equal(getGtmId(value), undefined);
  }
});

test('public pages emit one page view and published detail routes also emit a content view', () => {
  for (const [path, pageType] of [
    ['/', 'home'], ['/empresa', 'company'], ['/servicios', 'service_listing'],
    ['/proyectos', 'project_listing'], ['/blog', 'blog_listing'],
  ]) {
    assert.deepEqual(pageEvents(path, origin), [{
      event: 'page_view', page_path: path, page_location: `${origin}${path}`,
      page_type: pageType, content_type: null, content_id: null,
    }]);
  }

  for (const [path, type, pageType] of [
    ['/servicios/demo', 'service', 'service_detail'], ['/proyectos/demo', 'project', 'project_detail'],
    ['/blog/demo', 'blog_article', 'blog_article'],
  ]) {
    assert.deepEqual(pageEvents(path, origin, 'web'), [
      {
        event: 'page_view', page_path: path, page_location: `${origin}${path}`,
        page_type: pageType, content_type: type, content_id: 'demo',
      },
      { event: 'content_view', content_type: type, content_id: 'demo', category_id: 'web' },
    ]);
  }
  assert.equal(pageEvents('/blog/demo', origin, 'hello@example.test')[1].category_id, null);
  for (const path of ['/login', '/dashboard', '/builder-preview', '/blog/demo?email=private', '/blog/new']) {
    assert.deepEqual(pageEvents(path, origin), []);
  }
});

test('selection is scoped to internal detail links from home or listings', () => {
  assert.deepEqual(clickEvent({ path: '/', selectionHref: '/servicios/web' }), {
    event: 'content_select', source: 'home', content_type: 'service', content_id: 'web',
  });
  assert.deepEqual(clickEvent({ path: '/blog', selectionHref: '/blog/hello' }), {
    event: 'content_select', source: 'listing', content_type: 'blog_article', content_id: 'hello',
  });
  for (const href of ['/blog', '/blog?after=1', '/#contacto', '//blog/hello', 'https://example.test/blog/hello']) {
    assert.equal(clickEvent({ path: '/', selectionHref: href }), undefined);
  }
  assert.equal(clickEvent({ path: '/blog/hello', selectionHref: '/blog/other' }), undefined);
});

test('project and contact clicks only send allowlisted fields', () => {
  assert.deepEqual(clickEvent({ path: '/proyectos/demo', projectSite: true }), {
    event: 'project_site_click', content_type: 'project', content_id: 'demo',
  });
  assert.equal(clickEvent({ path: '/servicios/demo', projectSite: true }), undefined);
  assert.deepEqual(clickEvent({ path: '/', placement: 'home_contact', channel: 'whatsapp' }), {
    event: 'contact_click', placement: 'home_contact', channel: 'whatsapp', content_type: null, content_id: null,
  });
  assert.deepEqual(clickEvent({ path: '/servicios/demo', placement: 'footer', channel: 'phone' }), {
    event: 'contact_click', placement: 'footer', channel: 'phone', content_type: 'service', content_id: 'demo',
  });
  assert.equal(clickEvent({ path: '/', placement: 'footer', channel: 'linkedin' }), undefined);
  assert.equal(clickEvent({ path: '/', placement: 'unknown', channel: 'email' }), undefined);
});
