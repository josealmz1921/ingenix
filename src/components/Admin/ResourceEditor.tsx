'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import type { ResourceName } from '@/src/content/adminResources';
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
import { Form } from 'informed';
import Input from '@/src/components/Input';
import { validateSlug } from '@/src/utilities/formValidations';

const ReactEditor = dynamic(() => import('@/src/components/ReactEditorJS'), {
  ssr: false,
  loading: () => 'Cargando editor…',
});

export default function ResourceEditor({ resource, id }: { resource: ResourceName; id: string }) {
  const editorHandle = useRef<RichEditorHandle>(null);
  const [suggestedBody, setSuggestedBody] = useState<RichBody | null>(null);
  const [editedBody, setEditedBody] = useState(false);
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

  return (
    <main className={styles.content}>
      <Link href={`/dashboard/${resource}`}>← Volver a {definition.label}</Link>
      <h1>
        {creating ? 'Crear' : 'Editar'} {definition.singular.toLowerCase()}
      </h1>
      <p>
        {dirty ? 'Cambios sin guardar' : `Revisión ${revision}`}
      </p>
      {definition.fields.some((field) => field.kind === 'image') && (
        <p>Selecciona o arrastra las imágenes. Se subirán únicamente al guardar.</p>
      )}
      {loading && <LoadingPage message="Cargando contenido…" />}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      <Form
        onSubmit={() => editor.save(undefined, richContent ? async () => {
          if (!editorHandle.current) throw new Error('El editor todavía no está listo.');
          return await editorHandle.current.read();
        } : undefined)}
        className={styles.form}
        noValidate
      >
        <fieldset disabled={disabled} className={styles.form}>
          {creating && !definition.singleton && (
            <Input
              identifier="slug"
              label="Identificador / URL (no se podrá cambiar)"
              value={editor.slug}
              onChange={editor.setSlug}
              required
              maxLength={100}
              validate={validateSlug}
              placeholder="mi-proyecto"
            />
          )}

          {definition.fields.map((field) => {
            if (field.key === 'body' && richContent) {
              if (loading || editor.loadFailed) return null;

              return (
                <div key={field.key} className={styles.form}>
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
                  alt={isGallery ? undefined : String(document[field.key === 'logo' ? 'logoAlt' : 'imageAlt'] || '')}
                  disabled={disabled}
                  uploading={editor.uploadingField === field.key}
                  onChange={(files) => editor.changeAssets(field.key, files)}
                />
              );
            }
            return (
              <ResourceField
                key={field.key}
                field={field}
                value={String(document[field.key] || '')}
                categories={editor.categories}
                onChange={(value) => editor.change(field.key, value)}
                hasImage={['imageAlt', 'logoAlt'].includes(field.key) && Boolean(
                  editor.assets[field.key === 'logoAlt' ? 'logo' : 'image']?.length
                  || document[field.key === 'logoAlt' ? 'logo' : 'image'],
                )}
              />
            );
          })}
          <Switch
            label="Publicado"
            checked={document.published}
            disabled={disabled}
            onChange={(checked) => editor.change('published', checked)}
          />
          <p>
            Desmarcar Publicado y guardar retira el contenido del sitio. Los servicios y proyectos
            publicados pueden mostrarse en la portada según la selección configurada en Páginas.
            Allí se define su orden, diseño y visibilidad, sin copiar los registros al borrador.
          </p>
          <div className={styles.actions}>
            <button type="submit">
              {editor.busy
                ? 'Procesando…'
                : document.published
                  ? 'Guardar y publicar'
                  : 'Guardar borrador'}
            </button>
            {!creating && (
              <button className={styles.danger} type="button" onClick={editor.remove}>
                Eliminar
              </button>
            )}
          </div>
        </fieldset>
      </Form>
    </main>
  );
}
