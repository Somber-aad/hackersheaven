'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { getSocket } from '@/lib/socket';
import { channels as channelsApi } from '@/lib/api';
import { Divider } from '@/components/ui';
import type { Channel } from '@/types';

const BlockNoteEditor = dynamic<{ content: string; onChange: (c: string) => void }>(() => import('@/components/workspace/DocEditor'), { ssr: false });

interface DocPanelProps {
  channel: Channel;
}

export default function DocPanel({ channel }: DocPanelProps) {
  const [content, setContent] = useState(channel.docContent || '');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMounted = useRef(true);
  const lastContentRef = useRef(channel.docContent || '');

  useEffect(() => {
    isMounted.current = true;
    setContent(channel.docContent || '');
    lastContentRef.current = channel.docContent || '';

    return () => {
      isMounted.current = false;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
        const snapshot = lastContentRef.current;
        const socket = getSocket();
        socket.emit('doc:update', { channelId: channel._id, docContent: snapshot });
        channelsApi.updateDoc(channel._id, snapshot).catch(() => {});

        import('@/lib/stores/teamStore').then(({ useTeamStore }) => {
          useTeamStore.getState().updateChannelDoc(channel._id, snapshot);
        });
      }
    };
  }, [channel._id]);

  /* ── Debounced save via socket + API ── */
  const handleChange = useCallback(
    (newContent: string) => {
      setContent(newContent);
      lastContentRef.current = newContent;

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        const socket = getSocket();
        socket.emit('doc:update', { channelId: channel._id, docContent: newContent });
        channelsApi.updateDoc(channel._id, newContent).catch(() => {});
        
        import('@/lib/stores/teamStore').then(({ useTeamStore }) => {
          useTeamStore.getState().updateChannelDoc(channel._id, newContent);
        });
      }, 1500);
    },
    [channel._id]
  );

  /* ── Listen for remote doc updates ── */
  useEffect(() => {
    const socket = getSocket();
    const handleRemote = (data: { channelId: string; docContent: string }) => {
      if (data.channelId === channel._id && isMounted.current) {
        setContent(data.docContent);
      }
    };
    socket.on('doc:updated', handleRemote);
    
    // Emit channel join ONLY AFTER listener is firmly attached
    socket.emit('channel:join', { channelId: channel._id });

    return () => { socket.off('doc:updated', handleRemote); };
  }, [channel._id]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* ═══ Editor Area ═══ */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        <BlockNoteEditor key={channel._id} content={content} onChange={handleChange} />
      </div>

      {/* ═══ Thread Section ═══ */}
      <div style={{ flexShrink: 0, padding: '0 20px' }}>
        <Divider label="Thread" />
      </div>
      <div
        style={{
          height: 180,
          flexShrink: 0,
          overflowY: 'auto',
          padding: '12px 20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            No thread messages yet.
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Discuss this document with your team.
          </span>
        </div>
      </div>
    </div>
  );
}
