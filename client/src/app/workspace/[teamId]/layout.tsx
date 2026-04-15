'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { teams as teamsApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useTeamStore } from '@/lib/stores/teamStore';
import { useChatStore } from '@/lib/stores/chatStore';
import Sidebar from '@/components/workspace/Sidebar';
import { Skeleton } from '@/components/ui';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  const params = useParams();
  const teamId = params.teamId as string;
  const setTeam = useTeamStore((s) => s.setTeam);
  const setChannels = useTeamStore((s) => s.setChannels);
  const setMemberOnline = useTeamStore((s) => s.setMemberOnline);
  const activeChannelId = useChatStore((s) => s.activeChannelId);
  const setActiveChannel = useChatStore((s) => s.setActiveChannel);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  /* ── Load team data ── */
  useEffect(() => {
    if (!teamId) return;
    teamsApi
      .get(teamId)
      .then((res) => {
        setTeam(res.data.team);
        setChannels(res.data.channels);
        if (res.data.channels.length > 0 && !activeChannelId) {
          setActiveChannel(res.data.channels[0]._id);
        }
        // Persist so "Go to Workspace" always reopens the last visited workspace
        localStorage.setItem('lastWorkspaceId', teamId);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId]);

  /* ── Socket: join room + presence ── */
  useEffect(() => {
    const socket = getSocket();
    
    const handleConnect = () => {
      socket.emit('team:join', { teamId });
      if (activeChannelId) {
        socket.emit('channel:join', { channelId: activeChannelId });
      }
    };

    // Trigger immediately if already connected, else wait for 'connect' event
    if (socket.connected) handleConnect();
    socket.on('connect', handleConnect);

    const handlePresence = (data: { userId: string; isOnline: boolean }) => {
      setMemberOnline(data.userId, data.isOnline);
    };
    socket.on('presence:update', handlePresence);

    const handleDocUpdate = (data: { channelId: string; docContent: string }) => {
      useTeamStore.getState().updateChannelDoc(data.channelId, data.docContent);
    };
    socket.on('doc:updated', handleDocUpdate);

    const interval = setInterval(() => socket.emit('presence:ping'), 30000);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('presence:update', handlePresence);
      socket.off('doc:updated', handleDocUpdate);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId, activeChannelId]);

  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: 'var(--bg-base)' }}>
        {/* Sidebar skeleton */}
        <div style={{
          width: 248, backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-subtle)',
          padding: 16, display: 'flex', flexDirection: 'column', gap: 12,
        }}>
          <Skeleton width="70%" height={16} />
          <Skeleton width="50%" height={12} />
          <Skeleton width="100%" height={36} style={{ marginTop: 8 }} />
          <div style={{ height: 1, backgroundColor: 'var(--border-subtle)', margin: '8px 0' }} />
          <Skeleton width="40%" height={10} />
          <Skeleton width="80%" height={12} />
          <Skeleton width="65%" height={12} />
          <Skeleton width="75%" height={12} />
          <div style={{ marginTop: 'auto' }}>
            <div style={{ height: 1, backgroundColor: 'var(--border-subtle)', marginBottom: 12 }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Skeleton width={24} height={24} circle />
              <Skeleton width={80} height={12} />
            </div>
          </div>
        </div>
        {/* Main skeleton */}
        <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Skeleton width={200} height={18} />
          <Skeleton width="90%" height={14} />
          <Skeleton width="60%" height={14} />
          <Skeleton width="75%" height={14} />
        </div>
      </div>
    );
  }

  /* ── Error state ── */
  if (error) {
    return (
      <div style={{
        height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'var(--bg-base)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>
            Team not found or you don&apos;t have access.
          </p>
          <a href="/dashboard" style={{ fontSize: 14, color: 'var(--accent)', textDecoration: 'none' }}>
            Back to dashboard
          </a>
        </div>
      </div>
    );
  }

  /* ── 3-panel workspace ── */
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: 'var(--bg-base)' }}>
      {/* Sidebar — 248px fixed */}
      <Sidebar />

      {/* Main + Right panel container */}
      <div style={{ flex: 1, display: 'flex', minWidth: 0, overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}
