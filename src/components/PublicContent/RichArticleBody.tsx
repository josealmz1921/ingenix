import type { RichBody, RichListItem } from '@/src/content/richBody';
import styles from './RichArticleBody.module.css';

// Inline markup comes exclusively from the server's allowlist.
function RichList({ items, style }: {
  items: RichListItem[];
  style: 'ordered' | 'unordered' | 'checklist';
}) {
  const List = style === 'ordered' ? 'ol' : 'ul';

  return (
    <List className={styles.list} data-style={style}>
      {items.map((item, index) => (
        <li key={index}>
          {style === 'checklist' && (
            <input type="checkbox" aria-label="Estado de la tarea" checked={item.meta.checked} disabled />
          )}
          <span dangerouslySetInnerHTML={{ __html: item.content }} />
          {item.items.length > 0 && (
            <RichList items={item.items} style={style} />
          )}
        </li>
      ))}
    </List>
  );
}

export default function RichArticleBody({ body }: { body: RichBody }) {
  return (
    <div className={styles.body}>
      {body.blocks.map((block, index) => {
        switch (block.type) {
          case 'paragraph':
            return (
              <p key={index} dangerouslySetInnerHTML={{ __html: block.data.text }} />
            );
          case 'header': {
            const Heading = block.data.level === 2 ? 'h2' : 'h3';
            return (
              <Heading key={index} dangerouslySetInnerHTML={{ __html: block.data.text }} />
            );
          }
          case 'list':
            return (
              <RichList key={index} items={block.data.items} style={block.data.style} />
            );
          case 'accordion':
            return (
              <details key={index} className={styles.accordion}>
                <summary>{block.data.title || 'Más información'}</summary>
                <p>{block.data.content}</p>
              </details>
            );
        }
      })}
    </div>
  );
}
