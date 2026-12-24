import sanitizeHtml from 'sanitize-html';
import { RICH_BODY_MAX_BLOCKS, type RichBlock, type RichBody, type RichListItem } from '@/src/content/richBody';
import { ApiError } from './adminApi';

const MAX_BODY_BYTES = 192 * 1024;

function invalid(): never {
  throw new ApiError(400, 'El contenido enriquecido contiene bloques no válidos o supera el límite permitido.');
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
  return value as Record<string, unknown>;
}

function text(value: unknown, max: number) {
  if (typeof value !== 'string' || value.length > max) invalid();
  return value;
}

function inline(value: unknown, max: number) {
  return sanitizeHtml(text(value, max), {
    allowedTags: ['b', 'strong', 'i', 'em', 'a', 'br'],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['https'],
    allowProtocolRelative: false,
  });
}

export function validateRichBody(input: unknown, blog = false): RichBody {
  const { blocks } = object(input);
  if (!Array.isArray(blocks) || blocks.length > RICH_BODY_MAX_BLOCKS) invalid();

  let itemCount = 0;
  function listItems(input: unknown, checked: boolean, depth = 1): RichListItem[] {
    if (!Array.isArray(input) || input.length + itemCount > 300 || (depth > 3 && input.length)) invalid();
    itemCount += input.length;
    return input.map((item: unknown) => {
      const { content, meta, items } = object(item);
      return {
        content: inline(content, 2500),
        meta: checked ? { checked: object(meta).checked === true } : {},
        items: listItems(items, checked, depth + 1),
      };
    });
  }

  const result = {
    blocks: blocks.map((block: unknown): RichBlock => {
      const { type, data: rawData } = object(block);
      const data = object(rawData);
      switch (type) {
        case 'paragraph':
          return { type, data: { text: inline(data.text, MAX_BODY_BYTES) } };
        case 'header':
          if (data.level !== 2 && data.level !== 3) invalid();
          return { type, data: { text: inline(data.text, 600), level: data.level } };
        case 'list': {
          const { style } = data;
          if (style !== 'ordered' && style !== 'unordered' && style !== 'checklist') invalid();
          return { type, data: { style, items: listItems(data.items, style === 'checklist') } };
        }
        case 'accordion':
          if (blog) invalid();
          return { type, data: { title: text(data.title, 200).trim(), content: text(data.content, 5000) } };
        default:
          return invalid();
      }
    }),
  };
  if (new TextEncoder().encode(JSON.stringify(result)).length > MAX_BODY_BYTES) invalid();
  return result;
}

export function hasRichText(body: RichBody) {
  const hasText = (text: string) => Boolean(text.replace(/<[^>]*>|&nbsp;/g, '').trim());
  const hasListText = (items: RichListItem[]): boolean =>
    items.some((item) => hasText(item.content) || hasListText(item.items));

  return body.blocks.some((block) => {
    switch (block.type) {
      case 'paragraph':
      case 'header':
        return hasText(block.data.text);
      case 'list':
        return hasListText(block.data.items);
      case 'accordion':
        return Boolean(block.data.title || block.data.content.trim());
    }
  });
}
