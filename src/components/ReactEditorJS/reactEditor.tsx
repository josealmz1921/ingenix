'use client';

import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import EditorJS from '@editorjs/editorjs';
import classes from './reactEditor.module.css';
import { BLOG_EDITOR_JS_TOOLS, EDITOR_JS_TOOLS } from './tools';
import type { ReactEditorProps } from './types';

export default function ReactEditor({ initialValue, editorHandle, onChange, disabled, blog = false }: ReactEditorProps) {
  const holder = useRef<HTMLDivElement>(null);
  const initialData = useRef(initialValue);
  const editor = useRef<EditorJS | null>(null);
  const [failed, setFailed] = useState(false);
  const notifyChange = useEffectEvent(onChange);

  useImperativeHandle(editorHandle, () => ({
    async read() {
      if (!editor.current) throw new Error('El editor todavía no está listo. Si no carga, recarga la página.');
      const instance = editor.current;
      await instance.isReady;
      return await instance.save();
    },
  }), []);

  useEffect(() => {
    let active = true;
    let instance: EditorJS | undefined;

    // Let Strict Mode's first setup clean up before mounting a DOM editor.
    async function mount() {
      if (!active || !holder.current) return;
      try {
        instance = new EditorJS({
          holder: holder.current,
          tools: blog ? BLOG_EDITOR_JS_TOOLS : EDITOR_JS_TOOLS,
          ...(blog ? { inlineToolbar: ['bold', 'italic', 'link'], minHeight: 250 } : {}),
          placeholder: blog ? 'Escribe el contenido de tu artículo…' : 'Escribe el contenido de esta ficha…',
          data: initialData.current,
          onChange: () => { if (active) notifyChange(); },
        });
        await instance.isReady;
        if (active) editor.current = instance;
      } catch {
        if (active) setFailed(true);
      }
    }

    void Promise.resolve().then(mount);
    return () => {
      active = false;
      editor.current = null;
      if (instance) {
        const current = instance;
        // Editor.js exposes destroy only after initialization.
        void current.isReady.then(() => current.destroy(), () => {});
      }
    };
  }, [blog]);

  const heading = blog ? 'Contenido del artículo' : 'Contenido de la ficha';
  return (
    <section
      aria-label={heading}
      className={classes.editorContainer}
      inert={disabled}
      onInputCapture={onChange}
    >
      <h2>{heading}</h2>
      <p>Usa el botón «+» para añadir un bloque.</p>
      {failed && (
        <p role="alert">No se pudo cargar el editor. Recarga la página antes de guardar.</p>
      )}
      <div ref={holder} />
    </section>
  );
}
