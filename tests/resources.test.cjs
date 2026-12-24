const { test } = require('node:test');
const assert = require('node:assert/strict');
const createLoader = require('./load-ts.cjs');

function setup() {
  const store = new Map();
  let reads = 0;
  let writes = 0;
  let dbCalls = 0;
  const snapshot = path => ({ id: path.split('/').at(-1), exists: store.has(path), data: () => structuredClone(store.get(path)) });
  const doc = path => ({ path, get: async () => { reads++; return snapshot(path); } });
  const collection = name => {
    let filter = false;
    let cursor = '';
    let limit = 50;
    const query = {
      doc: id => doc(`${name}/${id}`),
      orderBy: () => query,
      where: (field, operator, value) => { assert.equal(field, 'document.published'); assert.equal(value, true); filter = true; return query; },
      limit: size => { limit = size; return query; },
      startAfter: value => { cursor = value; return query; },
      get: async () => {
        reads++;
        const docs = [...store.keys()].filter(path => path.startsWith(`${name}/`) && path.split('/')[1] > cursor)
          .filter(path => !filter || store.get(path).document.published).sort().slice(0, limit).map(snapshot);
        return { docs, size: docs.length };
      },
    };
    return query;
  };
  const db = {
    collection,
    runTransaction: async callback => {
      const actions = [];
      const result = await callback({
        get: async ref => { reads++; return snapshot(ref.path); },
        set: (ref, data) => actions.push(() => { store.set(ref.path, structuredClone(data)); writes++; }),
        delete: ref => actions.push(() => { store.delete(ref.path); writes++; }),
      });
      actions.forEach(action => action());
      return result;
    },
  };
  const load = createLoader({
    'server-only': {},
    react: { cache: fn => fn },
    './firebaseAdmin': {
      adminAuth: () => ({ verifyIdToken: async (token, revoked) => {
        assert.equal(revoked, true);
        if (token === 'revoked') throw new Error('Invalid');
        return { uid: 'fictional-user', admin: token === 'admin' ? true : token === 'string' ? 'true' : false };
      } }),
      adminDb: () => { dbCalls++; return db; },
    },
    'firebase-admin/firestore': { FieldValue: { serverTimestamp: () => 'server-time' } },
  });
  return { load, api: load('src/server/resources.ts'), store, counters: () => ({ reads, writes, dbCalls }) };
}

const document = (published = false) => ({ title: 'Ingenix', description: 'Software a medida', body: 'Contenido', published });
function request(body, token = 'admin', method = 'PUT') {
  return new Request('https://example.test/api/admin/content/services', {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(method !== 'GET' ? { body: JSON.stringify(body) } : {}),
  });
}

test('all resource operations authorize before database access', async () => {
  for (const token of ['', 'user', 'string', 'revoked']) {
    const { api, counters } = setup();
    for (const operation of [
      () => api.readResources(request(null, token, 'GET'), 'services'),
      () => api.readResources(request(null, token, 'GET'), 'blog', 'article'),
      () => api.writeResource(request({ revision: 0, document: document() }, token), 'projects', 'demo'),
      () => api.writeResource(request({ revision: 1 }, token, 'DELETE'), 'company', 'profile', true),
      () => api.readResources(request(null, token, 'GET'), 'contact', 'profile'),
      () => api.writeResource(request({ revision: 0, document: { published: true } }, token), 'contact', 'profile'),
    ]) assert.equal((await operation()).status, !token || token === 'revoked' ? 401 : 403);
    assert.deepEqual(counters(), { reads: 0, writes: 0, dbCalls: 0 });
  }
});

test('resource save, stale revision, read, publication and delete', async () => {
  const { api, store } = setup();
  let response = await api.writeResource(request({ document: document(), revision: 0 }), 'services', 'web');
  assert.equal(response.status, 200);
  assert.equal(store.get('cms_services/web').revision, 1);
  assert.equal(store.get('cms_services/web').document.published, false);
  assert.equal((await api.writeResource(request({ document: document(), revision: 0 }), 'services', 'web')).status, 409);
  response = await api.readResources(request(null, 'admin', 'GET'), 'services', 'web');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal((await response.json()).document.title, 'Ingenix');
  assert.equal((await api.writeResource(request({ document: document(true), revision: 1 }), 'services', 'web')).status, 200);
  assert.equal((await api.writeResource(request({ revision: 1 }), 'services', 'web', true)).status, 409);
  assert.equal((await api.writeResource(request({ revision: 2 }), 'services', 'web', true)).status, 200);
  assert.equal(store.has('cms_services/web'), false);
});

test('schema rejects arbitrary collections, fields, IDs, URLs, images and oversized input', async () => {
  const { api, counters } = setup();
  assert.equal((await api.writeResource(request({ document: document(), revision: 0 }), 'users', 'admin')).status, 404);
  for (const id of ['../home', 'foo/bar', '__proto__', 'UPPER', 'new']) {
    assert.equal((await api.writeResource(request({ document: document(), revision: 0 }), 'services', id)).status, 400);
  }
  assert.equal((await api.writeResource(request({ document: document(), revision: 0 }), 'company', 'other')).status, 400);
  for (const change of [
    { admin: true }, { published: 'true' }, { title: '' }, { title: 'a'.repeat(161) },
    { url: 'javascript:alert(1)' }, { url: 'https://user:password@example.test' },
    { image: 'https://evil.test/image.jpg', imageAlt: 'Imagen' }, { image: '/img/valid.jpg' },
  ]) assert.equal((await api.writeResource(request({ document: { ...document(), ...change }, revision: 0 }), 'services', 'web')).status, 400);
  assert.equal((await api.writeResource(request({ document: { ...document(), body: 'x'.repeat(270000) }, revision: 0 }), 'blog', 'post')).status, 413);
  assert.equal((await api.writeResource(request({ document: { ...document(), body: 'x'.repeat(270000) }, revision: 0 }), 'services', 'web')).status, 413);
  assert.equal(counters().writes, 0);
});

test('blog checks slug availability including drafts and rejects duplicate creations without overwriting', async () => {
  const { api, store } = setup();
  const check = async (slug, token = 'admin') => api.readResources(new Request(
    `https://example.test/api/admin/content/blog/${slug}?availability=1`,
    { headers: { Authorization: `Bearer ${token}` } },
  ), 'blog', slug);
  const save = (content, revision = 0) => api.writeResource(
    request({ document: content, revision }), 'blog', 'un-articulo',
  );
  assert.equal((await check('un-articulo', 'user')).status, 403);
  assert.equal((await check('new')).status, 400);
  assert.deepEqual(await (await check('un-articulo')).json(), { available: true });
  const article = {
    ...document(),
    seoTitle: ' Título SEO ',
    seoDescription: 'Descripción SEO',
    seoImage: '/img/social.png',
    seoImageAlt: 'Portada para compartir',
  };
  assert.equal((await save({ ...article, seoImageAlt: '' })).status, 400);
  assert.equal((await save({ ...article, seoDescription: 'a'.repeat(161) })).status, 400);
  assert.equal((await save(article)).status, 200);
  assert.deepEqual(await (await check('un-articulo')).json(), { available: false });
  const duplicate = await save({ ...article, title: 'Otro artículo' });
  assert.equal(duplicate.status, 409);
  assert.match((await duplicate.json()).error, /slug ya está en uso/);
  assert.equal(store.get('cms_blog/un-articulo').document.title, article.title);
  assert.equal(store.get('cms_blog/un-articulo').document.seoTitle, 'Título SEO');
  assert.equal((await save({ ...article, published: true }, 1)).status, 200);
  assert.deepEqual(await (await check('un-articulo')).json(), { available: false });
});

test('blog metadata uses optional SEO overrides and falls back to article content', async () => {
  let article = {
    ...document(true),
    image: '/img/cover.png',
    imageAlt: 'Portada',
  };
  const load = createLoader({
    '@/src/server/publicContent': {
      isPublicSection: (section) => section === 'blog',
      getPublicRecord: async () => ({ document: article }),
    },
    '@/src/components/PublicContent/ContentArticle': {},
    '@/src/components/Analytics/PublicPage': {},
  });
  const { generateMetadata } = load('app/(site)/[section]/[id]/page.tsx');
  const getMetadata = () => generateMetadata({ params: Promise.resolve({ section: 'blog', id: 'un-articulo' }) });
  const fallback = await getMetadata();
  assert.equal(fallback.title, article.title);
  assert.equal(fallback.description, article.description);
  assert.equal(fallback.alternates.canonical, '/blog/un-articulo');
  assert.deepEqual(fallback.openGraph.images, [{ url: article.image, alt: article.imageAlt }]);

  article = {
    ...article,
    seoTitle: 'Título buscadores',
    seoDescription: 'Descripción buscadores',
    seoImage: '/img/social.png',
    seoImageAlt: 'Portada al compartir',
  };
  const custom = await getMetadata();
  assert.equal(custom.openGraph.type, 'article');
  assert.equal(custom.title, article.seoTitle);
  assert.equal(custom.description, article.seoDescription);
  assert.equal(custom.twitter.card, 'summary_large_image');
  assert.deepEqual(custom.twitter.images, [{ url: article.seoImage, alt: article.seoImageAlt }]);
});

test('project writes persist normalized rich blocks and return them to the editor', async () => {
  const { api, store } = setup();
  const richBody = {
    version: '2.31.7',
    blocks: [{ id: 'client-id', type: 'paragraph', data: { text: '<b>Solución</b>' } }],
  };
  const response = await api.writeResource(
    request({ document: { ...document(), richBody }, revision: 0 }),
    'projects', 'demo',
  );
  const expected = { blocks: [{ type: 'paragraph', data: { text: '<b>Solución</b>' } }] };
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { revision: 1, richBody: expected });
  assert.deepEqual(store.get('cms_projects/demo').document.richBody, expected);
});

test('project galleries persist in order, project the first image as cover, and can be cleared', async () => {
  const { api } = setup();
  const gallery = [
    { src: '/img/second.png', alt: ' Segunda vista ' },
    { src: '/img/first.png', alt: 'Primera vista' },
  ];
  const read = async () => {
    const response = await api.readResources(request(null, 'admin', 'GET'), 'projects', 'demo');
    return (await response.json()).document;
  };
  const save = (gallery, revision) => api.writeResource(request({
    revision, document: { ...document(true), gallery, image: '/img/previous-cover.png' },
  }), 'projects', 'demo');
  assert.equal((await save(gallery, 0)).status, 200);
  const saved = await read();
  assert.deepEqual(saved.gallery, [{ ...gallery[0], alt: 'Segunda vista' }, gallery[1]]);
  assert.equal(saved.image, '/img/second.png');
  assert.equal(saved.imageAlt, 'Segunda vista');
  assert.equal((await save([], 1)).status, 200);
  assert.deepEqual((await read()).gallery, []);
  assert.equal((await read()).image, '');
});

test('only projects accept bounded galleries with valid image sources and descriptions', async () => {
  const { api, counters } = setup();
  const photo = { src: '/img/demo.png', alt: 'Captura del proyecto' };
  for (const gallery of [
    null, {}, [null], [photo, photo], Array(11).fill(photo),
    [{ ...photo, src: 'https://example.test/demo.png' }],
    [{ ...photo, alt: ' ' }], [{ ...photo, alt: 'a'.repeat(241) }], [{ ...photo, unknown: true }],
  ]) {
    assert.equal((await api.writeResource(request({
      revision: 0, document: { ...document(), gallery },
    }), 'projects', 'demo')).status, 400);
  }
  assert.equal((await api.writeResource(request({
    revision: 0, document: { ...document(), gallery: [photo] },
  }), 'services', 'demo')).status, 400);
  assert.equal(counters().writes, 0);
});

test('categories must exist, and published resources require published categories', async () => {
  const { api, store } = setup();
  const content = { ...document(true), categoryId: 'software' };
  const save = () => api.writeResource(request({ document: content, revision: 0 }), 'services', 'web');
  assert.equal((await save()).status, 400);
  store.set('cms_categories/software', { document: { title: 'Software', published: false }, revision: 1 });
  assert.equal((await save()).status, 400);
  store.get('cms_categories/software').document.published = true;
  assert.equal((await save()).status, 200);
});

test('public readers return only valid published projections; unpublished direct URLs remain private', async t => {
  const original = process.env.FIREBASE_ADMIN_PROJECT_ID;
  process.env.FIREBASE_ADMIN_PROJECT_ID = 'demo-ingenix-security';
  t.after(() => { if (original === undefined) delete process.env.FIREBASE_ADMIN_PROJECT_ID; else process.env.FIREBASE_ADMIN_PROJECT_ID = original; });
  const { load, store } = setup();
  const api = load('src/server/publicContent.ts');
  store.set('cms_services/draft', { document: document(), revision: 1 });
  store.set('cms_services/live', { document: document(true), revision: 3, updatedBy: 'PRIVATE' });
  store.set('cms_services/invalid', { document: { ...document(true), admin: true }, revision: 1 });
  const page = await api.getPublicList('servicios');
  assert.deepEqual(page.records.map(record => record.id), ['live']);
  assert.doesNotMatch(JSON.stringify(page), /PRIVATE|updatedBy/);
  assert.equal(await api.getPublicRecord('servicios', 'draft'), null);
  assert.equal(await api.getPublicRecord('servicios', '../draft'), null);
  assert.equal((await api.getPublicRecord('servicios', 'live')).document.title, 'Ingenix');
  const catalog = await api.getPublishedCatalog('services');
  assert.deepEqual(catalog.map(record => record.id), ['live']);
  assert.doesNotMatch(JSON.stringify(catalog), /PRIVATE|updatedBy/);
  for (let index = 0; index < 30; index++) {
    store.set(`cms_services/service-${index}`, { document: document(true), revision: 1 });
  }
  assert.equal((await api.getPublishedCatalog('services')).length, 31);
});

test('public articles render stored markup as literal text, never executable HTML', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const load = createLoader({ 'next/image': { __esModule: true, default: props => React.createElement('img', props) } });
  const { default: ContentArticle } = load('src/components/PublicContent/ContentArticle.tsx');
  const html = renderToStaticMarkup(React.createElement(ContentArticle, {
    record: { id: 'safe', revision: 0, document: { ...document(true), body: '<script>alert("literal")</script>' } },
  }));
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script/);
});

test('public projects render a carousel in gallery order and keep single legacy images static', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const load = createLoader({
    'next/image': { __esModule: true, default: props => React.createElement('img', props) },
  });
  const { default: ContentArticle } = load('src/components/PublicContent/ContentArticle.tsx');
  const render = fields => renderToStaticMarkup(React.createElement(ContentArticle, {
    project: true,
    record: { id: 'demo', revision: 0, document: { ...document(true), ...fields } },
  }));
  const legacy = { image: '/img/legacy.png', imageAlt: 'Imagen anterior' };
  assert.match(render(legacy), /<img[^>]+alt="Imagen anterior"/);
  assert.doesNotMatch(render(legacy), /aria-roledescription="carrusel"/);
  assert.doesNotMatch(render({ ...legacy, gallery: [] }), /<img/);
  const multi = render({
    ...legacy,
    gallery: [
      { src: '/img/second.png', alt: 'Segunda vista' },
      { src: '/img/first.png', alt: 'Primera vista' },
    ],
  });
  assert.match(multi, /aria-roledescription="carrusel".*<img[^>]+alt="Segunda vista".*<img[^>]+alt="Primera vista"/);
  assert.match(multi, /slick-prev/);
  assert.match(multi, /slick-next/);
  assert.doesNotMatch(multi, /legacy\.png/);
});

test('contact settings start empty, enforce a singleton, and use optimistic revisions', async () => {
  const { api, store } = setup();
  const initial = await api.readResources(request(null, 'admin', 'GET'), 'contact', 'profile');
  assert.equal(initial.status, 200);
  const empty = await initial.json();
  assert.equal(empty.revision, 0);
  assert.equal(empty.document.published, false);
  assert.equal(empty.document.facebookVisible, false);
  assert.equal(store.size, 0);
  assert.equal((await api.writeResource(request({ revision: 0, document: { published: true } }), 'contact', 'other')).status, 400);
  assert.equal((await api.writeResource(request({ revision: 0, document: { published: true, email: 'hello@example.test' } }), 'contact', 'profile')).status, 200);
  assert.equal(store.get('cms_contact/profile').revision, 1);
  assert.equal((await api.writeResource(request({ revision: 0, document: { published: true } }), 'contact', 'profile')).status, 409);
});

test('public contact fails closed, excludes hidden channels, and reflects removal without environment fallback', async (t) => {
  const original = process.env.FIREBASE_ADMIN_PROJECT_ID;
  process.env.FIREBASE_ADMIN_PROJECT_ID = 'demo-ingenix-security';
  t.after(() => { if (original === undefined) delete process.env.FIREBASE_ADMIN_PROJECT_ID; else process.env.FIREBASE_ADMIN_PROJECT_ID = original; });
  const { load, store } = setup();
  const { getPublicContact } = load('src/server/publicContent.ts');
  assert.deepEqual(await getPublicContact(), { address: '', links: [] });
  const doc = { published: true, email: 'hello@example.test', facebookUrl: 'https://facebook.com/example', facebookVisible: false };
  store.set('cms_contact/profile', { document: doc, revision: 5, updatedBy: 'PRIVATE' });
  const contact = await getPublicContact();
  assert.deepEqual(contact.links.map(link => link.channel), ['email']);
  assert.doesNotMatch(JSON.stringify(contact), /facebook|PRIVATE|revision|updatedBy/);
  doc.facebookVisible = true;
  assert.deepEqual((await getPublicContact()).links.map(link => link.channel), ['email', 'facebook']);
  doc.published = false;
  assert.deepEqual(await getPublicContact(), { address: '', links: [] });
  doc.published = true;
  doc.email = 'bad';
  assert.deepEqual(await getPublicContact(), { address: '', links: [] });
  store.delete('cms_contact/profile');
  assert.deepEqual(await getPublicContact(), { address: '', links: [] });
});
