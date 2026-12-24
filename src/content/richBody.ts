export type RichListItem = {
  content: string;
  meta: { checked?: boolean };
  items: RichListItem[];
};

export type RichBlock =
  | { type: 'paragraph'; data: { text: string } }
  | { type: 'header'; data: { text: string; level: 2 | 3 } }
  | { type: 'list'; data: { style: 'ordered' | 'unordered' | 'checklist'; items: RichListItem[] } }
  | { type: 'accordion'; data: { title: string; content: string } };

export type RichBody = { blocks: RichBlock[] };
export const RICH_BODY_MAX_BLOCKS = 150;

export function usesRichBody(resource: string) {
  return resource === 'services' || resource === 'projects' || resource === 'blog';
}

const escaped: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

export function plainTextBody(text: string): RichBody {
  const paragraphs = text ? text.split(/\r?\n(?:[ \t]*\r?\n)+/) : [];
  if (paragraphs.length > RICH_BODY_MAX_BLOCKS) {
    paragraphs.push(paragraphs.splice(RICH_BODY_MAX_BLOCKS - 1).join('\n\n'));
  }
  return {
    blocks: paragraphs.map((paragraph) => ({
      type: 'paragraph',
      data: { text: paragraph.replace(/[&<>]/g, (character) => escaped[character]).replace(/\r?\n/g, '<br>') },
    })),
  };
}
