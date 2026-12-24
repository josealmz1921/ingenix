import type { OutputData } from '@editorjs/editorjs';
import type { RefObject } from 'react';
import type { RichBody } from '@/src/content/richBody';

export type RichEditorHandle = { read: () => Promise<OutputData> };

export type ReactEditorProps = {
  initialValue: RichBody;
  editorHandle: RefObject<RichEditorHandle | null>;
  onChange: () => void;
  disabled: boolean;
  blog?: boolean;
};
