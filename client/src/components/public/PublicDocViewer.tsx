'use client';

import { useEffect, useMemo, useState } from 'react';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/mantine/style.css';

type PublicDocResponse = {
  id: string;
  name: string;
  docContent: string;
  updatedAt?: string;
};

export default function PublicDocViewer({ shareId }: { shareId: string }) {
  const [errorState, setErrorState] = useState<{ shareId: string; message: string } | null>(null);
  const [docState, setDocState] = useState<{ shareId: string; data: PublicDocResponse } | null>(null);

  const editor = useCreateBlockNote({
    domAttributes: {
      editor: {
        style: 'padding: 20px; min-height: 300px; font-family: inherit; font-size: 14px;',
      },
    },
  });

  useEffect(() => {
    if (!shareId) return;

    let cancelled = false;

    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/public/docs/${shareId}`)
      .then(async (r) => {
        if (!r.ok) {
          const body = await r.json().catch(() => ({}));
          throw new Error(body?.error || 'Failed to load document');
        }
        return r.json();
      })
      .then((data: PublicDocResponse) => {
        if (cancelled) return;
        setDocState({ shareId, data });
        setErrorState(null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setErrorState({ shareId, message: (e as { message?: string })?.message || 'Failed to load document' });
        setDocState(null);
      });

    return () => {
      cancelled = true;
    };
  }, [shareId]);

  useEffect(() => {
    const doc = docState?.shareId === shareId ? docState.data : null;
    if (!editor || !doc?.docContent) return;
    try {
      const parsed = JSON.parse(doc.docContent);
      editor.replaceBlocks(editor.document, parsed);
    } catch {
      // ignore if not JSON
    }
  }, [editor, docState, shareId]);

  const editorStyle = useMemo(
    () => ({
      '--bn-colors-editor-background': 'var(--bg-base)',
      '--bn-colors-editor-text': 'var(--text-primary)',
      '--bn-colors-menu-background': 'var(--bg-elevated)',
      '--bn-colors-menu-text': 'var(--text-primary)',
      '--bn-colors-tooltip-background': 'var(--bg-elevated)',
      '--bn-colors-tooltip-text': 'var(--text-primary)',
      '--bn-colors-hovered-background': 'var(--bg-hover)',
      '--bn-colors-selected-background': 'var(--bg-selected)',
      '--bn-colors-disabled-background': 'var(--bg-surface)',
      '--bn-colors-disabled-text': 'var(--text-muted)',
      '--bn-colors-side-menu': 'var(--text-muted)',
      '--bn-border-color': 'var(--border-subtle)',
      '--bn-font-family': 'inherit',
    } as React.CSSProperties),
    []
  );

  const doc = docState?.shareId === shareId ? docState.data : null;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
      <div style={{ maxWidth: 980, margin: '0 auto', padding: '24px 16px' }}>
        <div style={{ marginBottom: 12, fontSize: 18, fontWeight: 600 }}>
          {doc?.name || 'Document'}
        </div>

        {errorState?.shareId === shareId ? (
          <div style={{ fontSize: 13, color: 'var(--danger)' }}>{errorState.message}</div>
        ) : !doc ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading…</div>
        ) : (
          <div style={editorStyle}>
            <BlockNoteView editor={editor} theme="dark" editable={false} />
          </div>
        )}
      </div>
    </div>
  );
}
