'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import type { ContentField, ResourceName } from '@/src/content/adminResources';
import { plainTextBody, usesRichBody, type RichBody } from '@/src/content/richBody';
import { getProjectDraft } from '@/src/content/projectDrafts';
import { getProjectGallery, MAX_PROJECT_IMAGES, PROJECT_IMAGE_ALT_MAX } from '@/src/content/projectGallery';
import { getServiceDraft } from '@/src/content/serviceDrafts';
import type { RichEditorHandle } from '@/src/components/ReactEditorJS/types';
import { useResourceEditor } from './useResourceEditor';
import ResourceField from './ResourceField';
import styles from './admin.module.css';
import LoadingPage from '@/src/components/LoadingPage/LoadingPage';
import Dropzone from '@/src/components/Dropzone/Dropzone';
import Switch from '@/src/components/Switch/Switch';
import { Form, type FormState } from 'informed';
import Input from '@/src/components/Input';
import { SLUG_MAX_LENGTH, validateSlug } from '@/src/utilities/formValidations';

const ReactEditor = dynamic(() => import('@/src/components/ReactEditorJS'), {
  ssr: false,
  loading: () => 'Cargando editor…',
});

const articleFields = new Set(['title', 'description', 'body']);

export default function ResourceEditor({ resource, id }: { resource: ResourceName; id: string }) {
  const editorHandle = useRef<RichEditorHandle>(null);
  const seoDetails = useRef<HTMLDetailsElement>(null);
  const [suggestedBody, setSuggestedBody] = useState<RichBody | null>(null);
  const [editedBody, setEditedBody] = useState(false);
  const blog = resource === 'blog';
  const richContent = usesRichBody(resource);
  const editor = useResourceEditor(resource, id);
  const { definition, creating, document, revision, dirty, loading, error, message, disabled } =
    editor;
  const draftId = creating ? editor.slug : id;
  const draft = resource === 'projects' ? getProjectDraft(draftId)
    : resource === 'services' ? getServiceDraft(draftId)
    : undefined;
  const showDraft = draft && !editedBody && !suggestedBody
    && !(document.richBody?.blocks.length || String(document.body || '').trim());

  function loadDraft() {
    if (!showDraft) return;
    const { body, ...fields } = draft;
    for (const [field, value] of Object.entries(fields)) {
      if (!document[field]) editor.change(field, value);
    }
    setSuggestedBody(body);
    editor.markBodyDirty();
  }

  function revealSeoErrors(errors: FormState['errors']) {
    const details = seoDetails.current;
    const invalidFields = Object.keys(errors).filter((field) => errors[field]);
    if (!details || !invalidFields.some((field) => field.startsWith('seo'))) return;

    details.open = true;
    if (invalidFields[0]?.startsWith('seo')) {
      details.querySelector<HTMLElement>(`[name="${invalidFields[0]}"]`)?.focus();
    }
  }

  function renderField(field: ContentField) {
    if (field.key === 'body' && richContent) {
      if (loading || editor.loadFailed) return null;

      return (
        <div key={field.key} className={blog ? styles.blogEditorBody : styles.form}>
          {showDraft && (
            <button type="button" onClick={loadDraft}>
              Cargar contenido sugerido
            </button>
          )}
          <ReactEditor
            key={suggestedBody ? 'suggested' : 'stored'}
            editorHandle={editorHandle}
            initialValue={suggestedBody ?? document.richBody ?? plainTextBody(String(document.body || ''))}
            onChange={() => {
              setEditedBody(true);
              editor.markBodyDirty();
            }}
            disabled={disabled}
            blog={blog}
          />
        </div>
      );
    }

    if (resource === 'projects' && field.key === 'imageAlt') return null;
    if (field.kind === 'image') {
      const isGallery = resource === 'projects' && field.key === 'image';
      const storedAssets = isGallery
        ? getProjectGallery(document).map(({ src, alt }) => ({ preview: src, alt }))
        : document[field.key] ? [{ preview: String(document[field.key]) }] : [];
      return (
        <Dropzone
          key={field.key}
          label={isGallery ? 'Galería del proyecto' : field.label}
          values={editor.assets[field.key] ?? storedAssets}
          maxFiles={isGallery ? MAX_PROJECT_IMAGES : 1}
          galleryAltMaxLength={isGallery ? PROJECT_IMAGE_ALT_MAX : undefined}
          alt={isGallery ? undefined : String(document[`${field.key}Alt`] || '')}
          disabled={disabled}
          uploading={editor.uploadingField === field.key}
          onChange={(files) => editor.changeAssets(field.key, files)}
        />
      );
    }

    const imageKey = field.key.endsWith('Alt') ? field.key.slice(0, -3) : '';
    return (
      <ResourceField
        key={field.key}
        field={field}
        value={String(document[field.key] || '')}
        categories={editor.categories}
        onChange={(value) => editor.change(field.key, value)}
        hasImage={Boolean(imageKey && (
          editor.assets[imageKey]?.length || document[imageKey]
        ))}
      />
    );
  }

  const revisionLabel = dirty ? 'Cambios sin guardar' : `Revisión ${revision}`;
  const slugField = creating && !definition.singleton && (
    <Input
      identifier="slug"
      label={blog ? 'Slug / URL (no se podrá cambiar)' : 'Identificador / URL (no se podrá cambiar)'}
      value={editor.slug}
      onChange={editor.changeSlug}
      required
      maxLength={blog ? undefined : SLUG_MAX_LENGTH}
      validate={validateSlug}
      placeholder={blog ? 'mi-articulo' : 'mi-proyecto'}
    />
  );
  const publication = (
    <Switch
      label="Publicado"
      checked={document.published}
      disabled={disabled}
      onChange={(checked) => editor.change('published', checked)}
    />
  );
  const saveButton = (
    <button type="submit">
      {editor.busy
        ? 'Procesando…'
        : document.published
          ? 'Guardar y publicar'
          : 'Guardar borrador'}
    </button>
  );
  const deleteButton = !creating && (
    <button className={styles.danger} type="button" onClick={editor.remove}>
      Eliminar
    </button>
  );

  return (
    <main className={styles.content}>
      <Link href={`/dashboard/${resource}`}>← Volver a {definition.label}</Link>
      <h1>
        {creating ? 'Crear' : 'Editar'} {definition.singular.toLowerCase()}
      </h1>
      {!blog && <p>{revisionLabel}</p>}
      {!blog && definition.fields.some((field) => field.kind === 'image') && (
        <p>Selecciona o arrastra las imágenes. Se subirán únicamente al guardar.</p>
      )}
      {loading && <LoadingPage message="Cargando contenido…" />}
      {!blog && error && <p role="alert">{error}</p>}
      {!blog && message && <p role="status">{message}</p>}

      <Form
        onSubmit={() => editor.save(undefined, richContent ? async () => {
          if (!editorHandle.current) throw new Error('El editor todavía no está listo.');
          return await editorHandle.current.read();
        } : undefined)}
        className={blog ? `${styles.form} ${styles.blogForm}` : styles.form}
        focusOnInvalid={blog}
        onSubmitFailure={blog ? (state) => revealSeoErrors(state.errors as FormState['errors']) : undefined}
        noValidate
      >
        <fieldset disabled={disabled} className={styles.form}>
          {blog ? (
            <>
              <div className={styles.blogToolbar}>
                <div className={styles.blogToolbarRow}>
                  <p>{revisionLabel}</p>
                  {saveButton}
                </div>
                {error && <p role="alert">{error}</p>}
                {message && <p role="status">{message}</p>}
              </div>
              <div className={styles.blogLayout}>
                <section className={styles.blogCard} aria-label="Redacción">
                  {definition.fields.filter((field) => articleFields.has(field.key)).map(renderField)}
                </section>
                <aside className={styles.blogSidebar} aria-label="Ajustes del artículo">
                  <section className={styles.blogCard} aria-labelledby="blog-publication">
                    <h2 id="blog-publication">Publicación</h2>
                    {publication}
                    <p>Si lo desmarcas y guardas, el artículo dejará de verse en el blog.</p>
                    {creating && (
                      <div className={styles.blogSlug}>
                        {slugField}
                        <button type="button" onClick={editor.formatAndCheckSlug}>
                          Formatear y verificar slug
                        </button>
                        <div className={styles.blogSlugHelp}>
                          <p>Si dejas el slug vacío, el botón usará el título del artículo.</p>
                          <p role="status">{editor.slugFeedback}</p>
                        </div>
                      </div>
                    )}
                    {definition.fields.filter((field) => field.key === 'categoryId').map(renderField)}
                  </section>
                  <section className={styles.blogCard} aria-labelledby="blog-cover">
                    <h2 id="blog-cover">Portada</h2>
                    {definition.fields.filter((field) => field.key === 'image' || field.key === 'imageAlt').map(renderField)}
                  </section>
                  <details ref={seoDetails} className={styles.blogSeo}>
                    <summary>SEO y redes sociales <span>Opcional</span></summary>
                    <div className={styles.blogSeoFields}>
                      <p>Si dejas estos campos vacíos, se usarán el título, el resumen y la portada del artículo.</p>
                      {definition.fields.filter((field) => field.key.startsWith('seo')).map(renderField)}
                    </div>
                  </details>
                  {deleteButton}
                </aside>
              </div>
            </>
          ) : (
            <>
              {slugField}
              {definition.fields.map(renderField)}
              {publication}
              <p>
                Desmarcar Publicado y guardar retira el contenido del sitio. Los servicios y proyectos
                publicados pueden mostrarse en la portada según la selección configurada en Páginas.
                Allí se define su orden, diseño y visibilidad, sin copiar los registros al borrador.
              </p>
              <div className={styles.actions}>
                {saveButton}
                {deleteButton}
              </div>
            </>
          )}
        </fieldset>
      </Form>
    </main>
  );
}
