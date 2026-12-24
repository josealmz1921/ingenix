const assert = require('node:assert/strict');
const { test } = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const createLoader = require('./load-ts.cjs');

const load = createLoader({ 'server-only': {} });
const { plainTextBody, RICH_BODY_MAX_BLOCKS } = load('src/content/richBody.ts');
const { getProjectDraft } = load('src/content/projectDrafts.ts');
const { getServiceDraft } = load('src/content/serviceDrafts.ts');
const { validateResource } = load('src/server/resourceValidation.ts');
const { default: ContentArticle } = load('src/components/PublicContent/ContentArticle.tsx');

function paragraph(text) {
  return { type: 'paragraph', data: { text } };
}

function validate(blocks, resource = 'projects') {
  return validateResource(resource, {
    published: true,
    title: 'Nutriline',
    description: 'Resumen público.',
    body: 'Cuerpo anterior.',
    ...(blocks === undefined ? {} : { richBody: { blocks } }),
  });
}

function render(document) {
  return renderToStaticMarkup(React.createElement(ContentArticle, {
    record: { id: 'nutriline', revision: 1, document },
    project: true,
  }));
}

test('legacy plain text stays readable and is escaped when opened in the editor', () => {
  const document = validate();
  assert.equal(document.richBody, undefined);
  assert.match(render(document), /Cuerpo anterior/);
  assert.deepEqual(plainTextBody('Reto & solución\nSegunda línea\n\nLiteral <b>'), {
    blocks: [paragraph('Reto &amp; solución<br>Segunda línea'), paragraph('Literal &lt;b&gt;')],
  });
  const large = plainTextBody(Array.from({ length: 500 }, (_, i) => `p${i}`).join('\n\n'));
  assert.equal(large.blocks.length, RICH_BODY_MAX_BLOCKS);
  assert.match(large.blocks.at(-1).data.text, /p498<br>.*p499$/);
  assert.doesNotThrow(() => validate(large.blocks));
});

test('projects and services render validated blocks without replacing the article title', () => {
  const blocks = [
    { type: 'header', data: { text: 'La solución', level: 2 } },
    paragraph('Creamos <strong>una app</strong> y un <a href="https://example.test/">panel</a>.'),
    {
      type: 'list',
      data: {
        style: 'ordered',
        items: [{ content: 'Diseño', meta: {}, items: [{ content: 'Prototipo', meta: {}, items: [] }] }],
      },
    },
    { type: 'accordion', data: { title: 'Alcance', content: 'Android & iOS' } },
  ];
  for (const resource of ['services', 'projects']) {
    const document = validate(blocks, resource);
    assert.deepEqual(validateResource(resource, document), document);
    const html = render(document);
    assert.equal((html.match(/<h1>/g) || []).length, 1);
    assert.match(html, /<h2>La solución<\/h2>/);
    assert.match(html, /<strong>una app<\/strong>/);
    assert.match(html, /<ol[^>]*><li><span>Diseño<\/span><ol/);
    assert.match(html, /<details[^>]*><summary>Alcance<\/summary><p>Android &amp; iOS/);
    assert.doesNotMatch(html, /Cuerpo anterior/);
  }
  assert.doesNotMatch(render(validate([])), /Cuerpo anterior/);
});

test('rich content only accepts supported resources and bounded block structures', () => {
  assert.throws(() => validate([], 'company'), /Campos no permitidos/);
  assert.throws(() => validate([{ type: 'unknown', data: {} }]), /bloques no válidos/);
  assert.throws(() => validate([{ type: 'header', data: { text: 'Título', level: 1 } }]), /bloques no válidos/);
  assert.throws(() => validate(Array.from({ length: 151 }, () => paragraph('texto'))), /supera el límite/);
  assert.throws(() => validate([paragraph('ñ'.repeat(100_000))]), /supera el límite/);
});

test('blog preserves legacy text and requires meaningful content in the text editor', () => {
  const legacy = validate(undefined, 'blog');
  assert.match(render(legacy), /Cuerpo anterior/);
  const document = validateResource('blog', {
    ...legacy,
    body: '',
    richBody: { blocks: [paragraph('<em>Contenido del artículo</em>')] },
  });
  assert.match(render(document), /<em>Contenido del artículo<\/em>/);
  assert.throws(() => validate([paragraph('<strong>&nbsp;<br></strong>')], 'blog'), /Escribe el contenido/);
  assert.throws(() => validate([
    { type: 'accordion', data: { title: 'Título', content: 'Cuerpo' } },
  ], 'blog'), /bloques no válidos/);
});

test('rich content keeps approved markup and strips unapproved link protocols and attributes', () => {
  const document = validate([paragraph(
    '<b data-example="discard">A</b> <a href="mailto:email@example.test">B</a> ' +
    '<a href="//example.test">C</a> <a href="https://example.test" target="_blank">D</a>',
  )]);
  assert.equal(document.richBody.blocks[0].data.text, '<b>A</b> <a>B</a> <a>C</a> <a href="https://example.test">D</a>');
});

test('the three suggested project bodies are valid and render in the public article format', () => {
  for (const id of ['nutriline', 'kaband', 'bientasty']) {
    const { body, title, description, company, categoryLabel } = getProjectDraft(id);
    const document = validateResource('projects', {
      published: false, title, description, company, categoryLabel, richBody: body,
    });
    assert.deepEqual(document.richBody, body);
    assert.match(render(document), /<h2>El reto<\/h2>.*<h2>La solución<\/h2>.*<ul/);
  }
  assert.equal(getProjectDraft('constructor'), undefined);
  assert.equal(getProjectDraft('otro-proyecto'), undefined);
});

test('every service in the site catalogue has a valid suggested body', () => {
  const { homeSections } = load('src/content/home.ts');
  const catalogue = homeSections.find((section) => section.id === 'servicios');
  assert.equal(catalogue.content.items.length, 6);

  for (const { id, title } of catalogue.content.items) {
    const { body, ...fields } = getServiceDraft(id);
    const document = validateResource('services', { published: false, ...fields, richBody: body });
    assert.equal(document.title, title);
    assert.deepEqual(document.richBody, body);
    assert.match(render(document), /<h2>Para quién es<\/h2>.*<h2>Qué entregamos<\/h2>.*<details/);
  }
  assert.equal(getServiceDraft('constructor'), undefined);
  assert.equal(getServiceDraft('otro-servicio'), undefined);
});
