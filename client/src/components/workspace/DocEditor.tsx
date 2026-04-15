'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/mantine/style.css';

interface DocEditorProps {
  content: string;
  onChange: (content: string) => void;
}

export default function DocEditor({ content, onChange }: DocEditorProps) {
  const hasHydratedRef = useRef(false);
  const isApplyingRef = useRef(false);
  const lastAppliedContentRef = useRef<string | null>(null);
  const initialDocRef = useRef<unknown[] | null>(null);

  const editor = useCreateBlockNote({
    domAttributes: {
      editor: {
        style: 'padding: 20px; min-height: 300px; font-family: inherit; font-size: 14px;',
      },
    },
  });

  /* ── Hydrate editor with incoming content (doc switch / remote update) ── */
  useEffect(() => {
    if (!editor) return;

    // Capture initial blank document once so we can reliably reset later.
    if (!initialDocRef.current) {
      try {
        initialDocRef.current = JSON.parse(JSON.stringify(editor.document));
      } catch {
        initialDocRef.current = null;
      }
    }

    const incoming = (content || '').trim();
    if (!incoming) {
      // Reset to blank document when switching to an empty doc.
      if (lastAppliedContentRef.current !== '') {
        try {
          isApplyingRef.current = true;
          const blank = (initialDocRef.current || []) as any;
          editor.replaceBlocks(editor.document, blank);
        } catch {
          // ignore
        } finally {
          queueMicrotask(() => {
            isApplyingRef.current = false;
          });
        }
      }
      hasHydratedRef.current = true;
      lastAppliedContentRef.current = '';
      return;
    }

    // Avoid re-applying the same payload repeatedly
    if (lastAppliedContentRef.current === incoming) {
      hasHydratedRef.current = true;
      return;
    }

    // If the editor already matches the incoming payload, just mark as applied
    try {
      const current = JSON.stringify(editor.document);
      if (current === incoming) {
        hasHydratedRef.current = true;
        lastAppliedContentRef.current = incoming;
        return;
      }
    } catch {
      // ignore
    }

    try {
      const parsed = JSON.parse(incoming);
      if (!Array.isArray(parsed)) {
        hasHydratedRef.current = true;
        lastAppliedContentRef.current = incoming;
        return;
      }
      isApplyingRef.current = true;
      editor.replaceBlocks(editor.document, parsed);
      lastAppliedContentRef.current = incoming;
    } catch {
      // not JSON, ignore
      lastAppliedContentRef.current = incoming;
    } finally {
      // Let BlockNote settle before re-enabling onChange
      queueMicrotask(() => {
        isApplyingRef.current = false;
      });
      hasHydratedRef.current = true;
    }
  }, [editor, content]);

  /* ── Emit changes ── */
  const handleChange = useCallback(() => {
    if (!editor || !hasHydratedRef.current || isApplyingRef.current) return;
    const json = JSON.stringify(editor.document);
    lastAppliedContentRef.current = json;
    onChange(json);
  }, [editor, onChange]);

  /* ── Dark theme styling override ── */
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

  return (
    <div style={editorStyle}>
      <BlockNoteView
        editor={editor}
        theme="dark"
        onChange={handleChange}
      />
    </div>
  );
}
