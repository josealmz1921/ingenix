"use client";

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import { emptyResource, resourceDefinitions, type ResourceName, type ResourceDocument, type ResourceRecord } from '@/src/content/adminResources';
import { MAX_PROJECT_IMAGES, PROJECT_IMAGE_ALT_MAX } from '@/src/content/projectGallery';
import { uploadImage } from '@/src/utilities/cloudinary';
import { formatSlug, validateSlug } from '@/src/utilities/formValidations';
import { contentRequest } from './contentRequest';
import { confirmationTheme } from './confirmationTheme';
import type { PreviewFile } from '@/src/components/Dropzone/types';
import type { RichEditorHandle } from '@/src/components/ReactEditorJS/types';

/** Persistence and async state are kept out of the form markup. */
export function useResourceEditor(resource: ResourceName, id: string) {
  const definition = resourceDefinitions[resource];
  const creating = id === 'new';
  const router = useRouter();
  const pending = useRef(false);
  const [document, setDocument] = useState<ResourceDocument>(() => emptyResource(resource));
  const [saved, setSaved] = useState(() => JSON.stringify(emptyResource(resource)));
  const [slug, setSlug] = useState(definition.singleton ? 'profile' : '');
  const [slugCheck, setSlugCheck] = useState<{ slug: string; message: string } | null>(null);
  const [revision, setRevision] = useState(0);
  const [categories, setCategories] = useState<ResourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [assets, setAssets] = useState<Record<string, PreviewFile[]>>({});
  const uploadedFiles = useRef(new WeakMap<File, string>());
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [bodyDirty, setBodyDirty] = useState(false);
  const dirty = bodyDirty || JSON.stringify(document) !== saved || Object.keys(assets).length > 0;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!creating) {
          const record = await contentRequest(`${resource}/${id}`);
          if (active) {
            setDocument(record.document);
            setSaved(JSON.stringify(record.document));
            setRevision(record.revision);
          }
        }
        if (definition.fields.some(field => field.kind === 'category')) {
          const all: ResourceRecord[] = [];
          let cursor: string | null = null;
          do {
            const page = await contentRequest(`categories${cursor ? `?after=${encodeURIComponent(cursor)}` : ''}`);
            all.push(...page.records);
            cursor = page.next;
          } while (cursor && active);
          if (active) setCategories(all);
        }
      } catch (reason) {
        if (active) {
          setLoadFailed(true);
          setError(reason instanceof Error ? reason.message : 'No se pudo cargar.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [creating, definition, id, resource]);

  useEffect(() => {
    if (!dirty && !uploadingField) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ''; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, uploadingField]);

  function change(key: string, value: string | boolean) {
    setDocument(current => ({ ...current, [key]: value }));
    setMessage('');
  }

  function markBodyDirty() {
    if (pending.current) return;
    setBodyDirty(true);
    setMessage('');
  }

  /** Ref lock also prevents two actions within the same React render. */
  async function perform(operation: () => Promise<void>) {
    if (pending.current || loading || loadFailed) return;
    pending.current = true;
    setBusy(true); setError(''); setMessage('');
    try { await operation(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'No se pudo completar la operación.'); }
    finally { pending.current = false; setBusy(false); }
  }

  function changeSlug(value: string) {
    if (value === slug) return;
    setSlug(value);
    setSlugCheck(null);
  }

  async function assertBlogSlugAvailable(value: string) {
    const invalid = validateSlug(value);
    if (invalid) throw new Error(invalid);
    const result = await contentRequest(`blog/${encodeURIComponent(value)}?availability=1`);
    if (!result.available) throw new Error('Ese slug ya está en uso. Elige otro para el artículo.');
  }

  async function formatAndCheckSlug() {
    await perform(async () => {
      const formatted = formatSlug(slug.trim() || String(document.title || ''));
      setSlug(formatted);
      setSlugCheck(null);
      try {
        if (!formatted) throw new Error('Escribe un slug o un título con letras o números.');
        await assertBlogSlugAvailable(formatted);
        setSlugCheck({ slug: formatted, message: 'Slug disponible.' });
      } catch (reason) {
        setSlugCheck({
          slug: formatted,
          message: reason instanceof Error ? reason.message : 'No se pudo comprobar el slug.',
        });
      }
    });
  }

  async function save(event?: FormEvent<HTMLFormElement>, readBody?: RichEditorHandle['read']) {
    event?.preventDefault();
    await perform(async () => {
      if (creating && resource === 'blog') {
        setSlugCheck(null);
        await assertBlogSlugAvailable(slug);
      }
      if (resource === 'projects' && assets.image?.some(({ alt }) => (
        !alt?.trim() || alt.length > PROJECT_IMAGE_ALT_MAX
      ))) {
        throw new Error('Describe cada imagen de la galería antes de guardar.');
      }
      if (document.published || JSON.parse(saved).published === true) {
        const result = await Swal.fire({
          ...confirmationTheme(),
          title: document.published ? '¿Guardar y publicar?' : '¿Guardar y ocultar?',
          text: document.published ? 'Estos cambios serán visibles en el sitio.' : 'Este contenido dejará de mostrarse en el sitio.',
          icon: 'warning',
          confirmButtonText: document.published ? 'Guardar y publicar' : 'Guardar y ocultar',
        });
        if (!result.isConfirmed) return;
      }
      const target = creating ? slug : id;
      const nextDocument = { ...document };
      const richBody = await readBody?.();
      if (richBody) nextDocument.body = '';
      try {
        for (const [key, files] of Object.entries(assets)) {
          const uploaded = [];
          for (const asset of files) {
            let src = asset.preview;
            if (asset.file) {
              setUploadingField(key);
              const cached = uploadedFiles.current.get(asset.file);
              src = cached ?? (await uploadImage(asset.file)).secure_url;
              if (!cached) uploadedFiles.current.set(asset.file, src);
            }
            uploaded.push({ src, alt: asset.alt?.trim() ?? '' });
          }
          if (resource === 'projects' && key === 'image') {
            nextDocument.gallery = uploaded;
            nextDocument.image = uploaded[0]?.src ?? '';
            nextDocument.imageAlt = uploaded[0]?.alt ?? '';
          } else {
            nextDocument[key] = uploaded[0]?.src ?? '';
          }
        }
      } finally {
        setUploadingField(null);
      }
      const result = await contentRequest(`${resource}/${encodeURIComponent(target)}`, 'PUT', {
        document: richBody ? { ...nextDocument, richBody } : nextDocument,
        revision,
      });
      if (richBody) nextDocument.richBody = result.richBody;
      setDocument(nextDocument);
      setBodyDirty(false);
      setAssets({});
      setRevision(result.revision);
      setSaved(JSON.stringify(nextDocument));
      setMessage(document.published ? 'Contenido publicado.' : 'Borrador guardado.');
      if (creating) router.replace(`/dashboard/${resource}/${target}`);
    });
  }

  async function remove() {
    await perform(async () => {
      const result = await Swal.fire({
        ...confirmationTheme(true),
        title: '¿Eliminar este contenido?', text: 'Dejará de estar disponible. Las imágenes no se borrarán de Cloudinary.',
        icon: 'warning', confirmButtonText: 'Eliminar',
      });
      if (!result.isConfirmed) return;
      await contentRequest(`${resource}/${id}`, 'DELETE', { revision });
      setSaved(JSON.stringify(document));
      router.replace(`/dashboard/${resource}`);
    });
  }

  function changeAssets(key: string, files: PreviewFile[]) {
    if (pending.current || loading || loadFailed) return;
    if (!definition.fields.some(field => field.key === key && field.kind === 'image')) return;
    const isGallery = resource === 'projects' && key === 'image';
    if (isGallery && files.length > MAX_PROJECT_IMAGES) return;
    setAssets(current => ({ ...current, [key]: isGallery ? files : files.slice(0, 1) }));
    if (!files.length) {
      const altKey = `${key}Alt`;
      setDocument(current => ({
        ...current,
        [key]: '',
        [altKey]: '',
        ...(isGallery ? { gallery: [] } : {}),
      }));
    }
    setMessage('');
  }

  const slugFeedback = slugCheck?.slug === slug ? slugCheck.message : '';
  return { definition, creating, document, slug, changeSlug, slugFeedback, formatAndCheckSlug, revision, categories, loading, loadFailed, busy,
    error, message, dirty, disabled: busy || loading || loadFailed, change, markBodyDirty, save, remove, assets, changeAssets, uploadingField };
}
