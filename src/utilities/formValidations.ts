import type { ContentField } from '@/src/content/adminResources';

export type Validator = (value: unknown, values: Record<string, unknown>) => string | undefined;

export function isRequired(value: unknown) {
  return value == null || !String(value).trim() ? 'Este campo es requerido.' : undefined;
}

export function invalidEmail(value: unknown) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? '').trim())
    ? undefined : 'Ingresa un correo válido.';
}

export function validateSlug(value: unknown) {
  const text = String(value ?? '');
  return isRequired(value) || (text !== 'new' && text.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text)
    ? undefined : 'Usa hasta 100 caracteres: letras minúsculas, números y guiones. No uses «new».');
}

export function validateContentField(field: ContentField, value: unknown, hasImage = false) {
  const raw = String(value ?? '');
  const text = raw.trim();
  if ((field.required || hasImage) && !text) return 'Este campo es requerido.';
  if (raw.length > field.max) return `Máximo ${field.max} caracteres.`;
  if (!text) return undefined;
  if (field.kind === 'email') return invalidEmail(text);
  if (field.kind === 'category') return validateSlug(text);
  if (field.kind === 'url') {
    try {
      const url = new URL(text);
      if (url.protocol === 'https:' && !url.username && !url.password) return undefined;
    } catch { /* Report invalid URLs below. */ }
    return 'Usa un enlace HTTPS sin credenciales.';
  }
  if (field.kind === 'phone') {
    const digits = text.replace(/\D/g, '').length;
    const valid = field.key === 'whatsapp'
      ? /^[1-9]\d{6,14}$/.test(text)
      : /^\+?[1-9][\d\s()-]{5,39}$/.test(text) && digits >= 7 && digits <= 15;
    if (!valid) return 'Usa un número internacional válido.';
  }
  return undefined;
}
