import type { BlockToolConstructorOptions } from '@editorjs/editorjs';

type AccordionData = { title: string; content: string };

export default class AccordionTool {
  static get toolbox() {
    return {
      title: 'Acordeón',
      icon: '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M3 5h18v2H3zM3 11h18v2H3zM3 17h18v2H3z"/></svg>',
    };
  }

  private readonly data: AccordionData;
  private readonly block: BlockToolConstructorOptions<AccordionData>['block'];

  constructor({ data, block }: BlockToolConstructorOptions<AccordionData>) {
    this.data = { title: data?.title ?? '', content: data?.content ?? '' };
    this.block = block;
  }

  render() {
    const wrapper = document.createElement('div');
    wrapper.className = 'ce-accordion';

    const title = document.createElement('input');
    title.placeholder = 'Título del acordeón';
    title.setAttribute('aria-label', title.placeholder);
    title.maxLength = 200;
    title.value = this.data.title;
    title.oninput = () => {
      this.data.title = title.value;
      this.block.dispatchChange();
    };

    const content = document.createElement('textarea');
    content.placeholder = 'Contenido del acordeón';
    content.setAttribute('aria-label', content.placeholder);
    content.maxLength = 5000;
    content.value = this.data.content;
    content.oninput = () => {
      this.data.content = content.value;
      this.block.dispatchChange();
    };

    wrapper.append(title, content);
    return wrapper;
  }

  save() {
    return { ...this.data };
  }

  validate(data: AccordionData) {
    return Boolean(data.title.trim() || data.content.trim());
  }
}
