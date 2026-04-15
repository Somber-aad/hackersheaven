'use client';

import { useMemo, useState, useCallback } from 'react';
import { PanelRightClose, PanelRightOpen, Hash, FileText, Lock } from 'lucide-react';
import { useTeamStore } from '@/lib/stores/teamStore';
import { useChatStore } from '@/lib/stores/chatStore';
import { useUIStore } from '@/lib/stores/uiStore';
import { Avatar, Badge, Button } from '@/components/ui';
import ChatPanel from '@/components/workspace/ChatPanel';
import DocPanel from '@/components/workspace/DocPanel';
import AIPanel from '@/components/workspace/AIPanel';

export default function WorkspacePage() {
  const channels = useTeamStore((s) => s.channels);
  const members = useTeamStore((s) => s.members);
  const onlineUsers = useTeamStore((s) => s.onlineUsers);
  const activeChannelId = useChatStore((s) => s.activeChannelId);
  const isAIPanelOpen = useUIStore((s) => s.isAIPanelOpen);
  const toggleAIPanel = useUIStore((s) => s.toggleAIPanel);
  const [isSharingDoc, setIsSharingDoc] = useState(false);

  const activeChannel = useMemo(
    () => channels.find((c) => c._id === activeChannelId) || null,
    [channels, activeChannelId]
  );

  const onlineMembers = useMemo(
    () => members.filter((m) => onlineUsers.has(m.id || m._id || '')),
    [members, onlineUsers]
  );

  /* ── Channel type icon ── */
  const channelIcon = activeChannel?.isPrivate
    ? <Lock size={14} style={{ color: 'var(--ch-private)' }} />
    : activeChannel?.type === 'doc'
      ? <FileText size={14} style={{ color: 'var(--ch-doc)' }} />
      : <Hash size={14} style={{ color: 'var(--ch-chat)' }} />;

  const channelBadgeVariant = activeChannel?.isPrivate
    ? 'private' as const
    : activeChannel?.type === 'doc'
      ? 'doc' as const
      : 'chat' as const;

  const handleCopyPublicDocLink = useCallback(async () => {
    if (!activeChannel || activeChannel.type !== 'doc') return;
    setIsSharingDoc(true);
    try {
      const { channels: channelsApi } = await import('@/lib/api');
      const res = await channelsApi.publicLink(activeChannel._id);
      const shareId = res?.data?.shareId;
      if (!shareId) return;

      const link = `${window.location.origin}/doc/${shareId}`;
      try {
        await navigator.clipboard.writeText(link);
        alert('Public link copied to clipboard');
      } catch {
        window.prompt('Copy public link:', link);
      }
    } catch (err) {
      console.error('Failed to create public link', err);
    } finally {
      setIsSharingDoc(false);
    }
  }, [activeChannel]);

  return (
    <>
      {/* ═══ Main Content Panel ═══ */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          overflow: 'hidden',
          backgroundColor: 'var(--bg-base)',
        }}
      >
        {/* ── Top Bar — 52px ── */}
        <div
          style={{
            height: 52,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          {/* Left: channel info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {activeChannel ? (
              <>
                {channelIcon}
                <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>
                  {activeChannel.name}
                </span>
                <Badge variant={channelBadgeVariant} style={{ marginLeft: 4 }}>
                  {activeChannel.isPrivate ? 'private' : activeChannel.type}
                </Badge>
              </>
            ) : (
              <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>Select a channel</span>
            )}
          </div>

          {/* Right: avatar group + AI toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {activeChannel?.type === 'doc' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyPublicDocLink}
                disabled={isSharingDoc}
                title="Create a public link to view this doc without login"
              >
                {isSharingDoc ? 'Creating link...' : 'Public link'}
              </Button>
            )}
            {/* Online avatars */}
            <div style={{ display: 'flex', marginRight: 4 }}>
              {(onlineMembers.length > 0 ? onlineMembers : members)
                .slice(0, 4)
                .map((m, i) => (
                  <div
                    key={m.id || m._id || i}
                    style={{
                      marginLeft: i > 0 ? -6 : 0,
                      position: 'relative',
                      zIndex: 4 - i,
                    }}
                  >
                    <Avatar
                      name={m.name}
                      size="sm"
                      style={{
                        border: '2px solid var(--bg-base)',
                      }}
                    />
                  </div>
                ))}
            </div>

            {/* AI panel toggle */}
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              onClick={toggleAIPanel}
              title={isAIPanelOpen ? 'Close AI panel' : 'Open AI panel'}
            >
              {isAIPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            </Button>
          </div>
        </div>

        {/* ── Content Area ── */}
        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {activeChannel ? (
            activeChannel.type === 'doc' ? (
              <DocPanel key={activeChannel._id} channel={activeChannel} />
            ) : (
              <ChatPanel channel={activeChannel} />
            )
          ) : (
            /* Empty state */
            <div
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
              }}
            >
              <Hash size={40} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)' }}>
                Select a channel to get started
              </span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 240, textAlign: 'center' }}>
                Pick a channel from the sidebar to start chatting or editing docs.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ═══ AI Right Panel — 320px collapsible ═══ */}
      <div
        style={{
          width: isAIPanelOpen ? 320 : 0,
          flexShrink: 0,
          backgroundColor: 'var(--bg-surface)',
          borderLeft: isAIPanelOpen ? '1px solid var(--border-subtle)' : 'none',
          overflow: 'hidden',
          transition: 'width 150ms ease',
        }}
      >
        {/* Inner wrapper keeps full width so AI state is preserved when collapsed */}
        <div style={{ width: 320, height: '100%' }}>
          <AIPanel />
        </div>
      </div>
    </>
  );
}
