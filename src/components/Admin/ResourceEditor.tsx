'use client';

import Link from 'next/link';
import type { ResourceName } from '@/src/content/adminResources';
import { useResourceEditor } from './useResourceEditor';
import ResourceField from './ResourceField';
import styles from './admin.module.css';
import LoadingPage from '@/src/components/LoadingPage/LoadingPage';
import Dropzone from '@/src/components/Dropzone/Dropzone';
import Switch from '@/src/components/Switch/Switch';
import { Form } from 'informed';
import Input from '@/src/components/Input';
import { validateSlug } from '@/src/utilities/formValidations';

export default function ResourceEditor({ resource, id }: { resource: ResourceName; id: string }) {
  const editor = useResourceEditor(resource, id);
  const { definition, creating, document, revision, dirty, loading, error, message, disabled } =
    editor;

  return (
    <main className={styles.content}>
      <Link href={`/dashboard/${resource}`}>← Volver a {definition.label}</Link>
      <h1>
        {creating ? 'Crear' : 'Editar'} {definition.singular.toLowerCase()}
      </h1>
      <p>
        {dirty ? 'Cambios sin guardar' : `Revisión ${revision}`} · El contenido se guarda como texto
        plano, sin interpretar HTML.
      </p>
      {definition.fields.some((field) => field.kind === 'image') && (
        <p>Selecciona o arrastra las imágenes. Se subirán únicamente al guardar. Cada campo admite una sola imagen.</p>
      )}
      {loading && <LoadingPage message="Cargando contenido…" />}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      <Form onSubmit={() => editor.save()} className={styles.form} noValidate>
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
            if (field.kind === 'image') {
              return (
                <Dropzone
                  key={field.key}
                  label={field.label}
                  values={editor.assets[field.key] ?? (
                    document[field.key] ? [{ preview: String(document[field.key]) }] : []
                  )}
                  maxFiles={1}
                  alt={String(document[field.key === 'logo' ? 'logoAlt' : 'imageAlt'] || '')}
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
