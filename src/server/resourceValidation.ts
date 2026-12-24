import { resourceDefinitions, type ResourceDocument, type ResourceName } from '@/src/content/adminResources';
import { isAllowedImageSource } from '@/src/utilities/pageBuilder';
import { ApiError } from './adminApi';
import { usesRichBody } from '@/src/content/richBody';
import { hasRichText, validateRichBody } from './richBodyValidation';
import { MAX_PROJECT_IMAGES, PROJECT_IMAGE_ALT_MAX } from '@/src/content/projectGallery';
import { validateSlug } from '@/src/utilities/formValidations';

export function validateResourceId(resource: ResourceName, id: string) {
  if (validateSlug(id) || (resourceDefinitions[resource].singleton && id !== 'profile')) {
    throw new ApiError(400, 'Identificador no válido. Usa letras minúsculas, números y guiones.');
  }
  return id;
}

export function validateResource(resource: ResourceName, input: unknown): ResourceDocument {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ApiError(400, 'Contenido no válido.');
  const raw = input as Record<string, unknown>;
  const definition = resourceDefinitions[resource];
  const allowed = new Set(['published', ...definition.fields.map(field => field.key)]);
  if (usesRichBody(resource)) allowed.add('richBody');
  if (resource === 'projects') allowed.add('gallery');
  if (Object.keys(raw).some(key => !allowed.has(key)) || typeof raw.published !== 'boolean') {
    throw new ApiError(400, 'Campos no permitidos o estado de publicación no válido.');
  }
  const richBody = usesRichBody(resource) && Object.hasOwn(raw, 'richBody')
    ? validateRichBody(raw.richBody, resource === 'blog')
    : undefined;
  const result: ResourceDocument = { published: raw.published };
  for (const field of definition.fields) {
    if (resource === 'projects' && Object.hasOwn(raw, 'gallery') && ['image', 'imageAlt'].includes(field.key)) continue;
    if (field.kind === 'checkbox') {
      const value = raw[field.key] ?? false;
      if (typeof value !== 'boolean') throw new ApiError(400, `${field.label}: valor no válido.`);
      result[field.key] = value;
      continue;
    }
    const value = raw[field.key] ?? '';
    if (typeof value !== 'string' || value.length > field.max) throw new ApiError(400, `${field.label}: máximo ${field.max} caracteres.`);
    const text = value.trim();
    if (field.required && !text && !(field.key === 'body' && richBody)) {
      throw new ApiError(400, `${field.label} es obligatorio.`);
    }
    if (text && field.kind === 'url') {
      let valid = false;
      try { const url = new URL(text); valid = url.protocol === 'https:' && !url.username && !url.password; } catch { /* Invalid URL. */ }
      if (!valid) throw new ApiError(400, 'Usa un enlace HTTPS sin credenciales.');
    }
    if (text && field.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) throw new ApiError(400, 'Correo no válido.');
    if (text && field.kind === 'phone') {
      const digits = text.replace(/\D/g, '').length;
      const valid = field.key === 'whatsapp' ? /^[1-9]\d{6,14}$/.test(text) : /^\+?[1-9][\d\s()-]{5,39}$/.test(text) && digits >= 7 && digits <= 15;
      if (!valid) throw new ApiError(400, `${field.label}: usa un número internacional válido.`);
    }
    if (text && field.kind === 'category') validateResourceId('categories', text);
    if (text && field.kind === 'image') {
      // Same image policy as the page builder and next/image; no arbitrary hosts.
      if (!isAllowedImageSource(text)) throw new ApiError(400, 'Usa imágenes locales de /img/ o del Cloudinary configurado.');
    }
    result[field.key] = text;
  }
  if (resource === 'projects' && Object.hasOwn(raw, 'gallery')) {
    if (!Array.isArray(raw.gallery) || raw.gallery.length > MAX_PROJECT_IMAGES) {
      throw new ApiError(400, `La galería admite hasta ${MAX_PROJECT_IMAGES} imágenes.`);
    }
    const sources = new Set<string>();
    result.gallery = raw.gallery.map((entry: unknown) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)
        || Object.keys(entry).some(key => key !== 'src' && key !== 'alt')) {
        throw new ApiError(400, 'Imagen de galería no válida.');
      }
      const { src, alt } = entry as Record<string, unknown>;
      if (typeof src !== 'string' || src.length > 2048 || !isAllowedImageSource(src.trim())) {
        throw new ApiError(400, 'Usa imágenes locales de /img/ o del Cloudinary configurado.');
      }
      if (typeof alt !== 'string' || alt.length > PROJECT_IMAGE_ALT_MAX || !alt.trim()) {
        throw new ApiError(400, 'Describe cada imagen de la galería para accesibilidad.');
      }
      const source = src.trim();
      if (sources.has(source)) throw new ApiError(400, 'La galería no admite imágenes duplicadas.');
      sources.add(source);
      return { src: source, alt: alt.trim() };
    });
    result.image = result.gallery[0]?.src ?? '';
    result.imageAlt = result.gallery[0]?.alt ?? '';
  }
  if (result.image && !result.imageAlt) throw new ApiError(400, 'Describe la imagen para accesibilidad.');
  if (result.logo && !result.logoAlt) throw new ApiError(400, 'Describe el logo para accesibilidad.');
  if (result.seoImage && !result.seoImageAlt) {
    throw new ApiError(400, 'Describe la imagen para compartir.');
  }
  if (resource === 'blog' && richBody && !hasRichText(richBody)) {
    throw new ApiError(400, 'Escribe el contenido del artículo.');
  }
  if (richBody) result.richBody = richBody;
  return result;
}
