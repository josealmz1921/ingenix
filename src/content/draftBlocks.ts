import type { RichBlock } from './richBody';

export function heading(text: string): RichBlock {
  return { type: 'header', data: { text, level: 2 } };
}

export function paragraph(text: string): RichBlock {
  return { type: 'paragraph', data: { text } };
}

export function list(...items: string[]): RichBlock {
  return {
    type: 'list',
    data: {
      style: 'unordered',
      items: items.map((content) => ({ content, meta: {}, items: [] })),
    },
  };
}
