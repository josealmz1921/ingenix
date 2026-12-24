import type { EditorConfig } from '@editorjs/editorjs';
import Header from '@editorjs/header';
import List from '@editorjs/list';
import AccordionTool from './components/AccordionTool';

export const BLOG_EDITOR_JS_TOOLS: EditorConfig['tools'] = {
  header: {
    class: Header,
    inlineToolbar: true,
    config: { levels: [2, 3], defaultLevel: 2 },
  },
  list: {
    class: List,
    inlineToolbar: true,
    config: { maxLevel: 3, counterTypes: ['numeric'] },
  },
};

export const EDITOR_JS_TOOLS: EditorConfig['tools'] = {
  ...BLOG_EDITOR_JS_TOOLS,
  accordion: { class: AccordionTool },
};
