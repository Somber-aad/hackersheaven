'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Settings, LogOut, LayoutDashboard, Folder, Shield, PenTool, Rocket, Globe, Compass, Award, Plus, Pencil, Trash2, Check, X, ArrowLeft } from 'lucide-react';
import { useTeamStore } from '@/lib/stores/teamStore';
import { useChatStore } from '@/lib/stores/chatStore';
import { useAuthStore } from '@/lib/stores/authStore';
import { Avatar, InviteCode, ChannelItem, Divider, Button, Input, Badge } from '@/components/ui';
import type { ChannelType } from '@/components/ui/ChannelItem';
import type { Channel } from '@/types';

function getChannelItemType(ch: Channel): ChannelType {
  if (ch.isPrivate) return 'private';
  return ch.type === 'doc' ? 'doc' : 'chat';
}

function ToolItem({ icon, label, active, href }: { icon: React.ReactNode, label: string, active: boolean, href: string }) {
  return (
    <Link href={href} style={{ textDecoration: 'none' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        height: 32, padding: '0 10px', borderRadius: 'var(--radius-md)',
        cursor: 'pointer', transition: 'all 150ms ease',
        backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: active ? 'var(--accent)' : 'var(--text-muted)' }}>
          {icon}
        </div>
        <span style={{ fontSize: 13, fontWeight: active ? 500 : 400 }}>{label}</span>
      </div>
    </Link>
  );
}

export default function Sidebar() {
  const router = useRouter();
  const team = useTeamStore((s) => s.team);
  const channels = useTeamStore((s) => s.channels);
  const addChannel = useTeamStore((s) => s.addChannel);
  const updateChannel = useTeamStore((s) => s.updateChannel);
  const removeChannel = useTeamStore((s) => s.removeChannel);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const activeChannelId = useChatStore((s) => s.activeChannelId);
  const setActiveChannel = useChatStore((s) => s.setActiveChannel);

  const [creatingType, setCreatingType] = useState<'chat' | 'doc' | null>(null);
  const [newName, setNewName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  
  const pathname = usePathname();
  const isToolActive = (path: string) => pathname.includes(`/workspace/${team?._id}/${path}`);

  const chatChannels = channels.filter((c) => c.type === 'chat' && !c.isPrivate);
  const docChannels = channels.filter((c) => c.type === 'doc' && !c.isPrivate);
  const privateChannels = channels.filter((c) => c.isPrivate);

  const isLeader = useMemo(() => {
    if (!team || !user) return false;
    const leaderId = typeof team.leaderId === 'string'
      ? team.leaderId
      : (team.leaderId?._id || team.leaderId?.id);
    const userId = user.id || user._id;
    return Boolean(leaderId) && Boolean(userId) && String(leaderId) === String(userId);
  }, [team, user]);

  const handleChannelClick = useCallback(
    (channelId: string) => {
      setActiveChannel(channelId);
      if (team && !pathname.endsWith(`/workspace/${team._id}`)) {
        router.push(`/workspace/${team._id}`);
      }
    },
    [setActiveChannel, pathname, router, team]
  );

  const handleLogout = useCallback(() => {
    logout();
    router.push('/login');
  }, [logout, router]);

  const startCreate = useCallback((type: 'chat' | 'doc') => {
    setCreatingType(type);
    setNewName('');
  }, []);

  const cancelCreate = useCallback(() => {
    setCreatingType(null);
    setNewName('');
  }, []);

  const submitCreate = useCallback(async () => {
    if (!creatingType || !newName.trim()) return;
    setIsCreating(true);
    try {
      const { channels: channelsApi } = await import('@/lib/api');
      const res = await channelsApi.create({ name: newName.trim(), type: creatingType });
      if (res?.data?.channel?._id) {
        addChannel(res.data.channel);
        setCreatingType(null);
        setNewName('');
      }
    } catch (err) {
      console.error('Failed to create channel', err);
    } finally {
      setIsCreating(false);
    }
  }, [addChannel, creatingType, newName]);

  const startEdit = useCallback((ch: Channel) => {
    setEditingId(ch._id);
    setEditName(ch.name);
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingId(null);
    setEditName('');
  }, []);

  const submitEdit = useCallback(async () => {
    if (!editingId || !editName.trim()) return;
    setIsEditing(true);
    try {
      const { channels: channelsApi } = await import('@/lib/api');
      const res = await channelsApi.rename(editingId, editName.trim());
      if (res?.data?.channel?._id) {
        updateChannel(res.data.channel);
        setEditingId(null);
        setEditName('');
      }
    } catch (err) {
      console.error('Failed to rename channel', err);
    } finally {
      setIsEditing(false);
    }
  }, [editName, editingId, updateChannel]);

  const submitDelete = useCallback(async (channelId: string) => {
    try {
      const { channels: channelsApi } = await import('@/lib/api');
      await channelsApi.remove(channelId);
      removeChannel(channelId);
      if (activeChannelId === channelId) {
        setActiveChannel(null);
      }
    } catch (err) {
      console.error('Failed to delete channel', err);
    }
  }, [activeChannelId, removeChannel, setActiveChannel]);

  const renderCreateRow = (type: 'chat' | 'doc') => {
    if (creatingType !== type) return null;
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px', marginTop: 6 }}>
        <Input
          placeholder={type === 'chat' ? 'new-channel' : 'new-doc'}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          style={{ height: 32, fontSize: 13 }}
        />
        <Button variant="ghost" size="sm" iconOnly onClick={submitCreate} disabled={!newName.trim() || isCreating} title="Create">
          <Check size={14} />
        </Button>
        <Button variant="ghost" size="sm" iconOnly onClick={cancelCreate} disabled={isCreating} title="Cancel">
          <X size={14} />
        </Button>
      </div>
    );
  };

  return (
    <aside
      style={{
        width: 248,
        height: '100vh',
        backgroundColor: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      {/* ═══ Back to Dashboard ═══ */}
      <div style={{ padding: '10px 12px 0', flexShrink: 0 }}>
        <button
          onClick={() => router.push('/home')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', fontSize: 12, padding: '4px 6px',
            borderRadius: 6, transition: '150ms',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
        >
          <ArrowLeft size={13} /> Dashboard
        </button>
      </div>

      {/* ═══ Team Header — 64px ═══ */}
      <div
        style={{
          height: 64,
          padding: '0 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--text-primary)',
            letterSpacing: '-0.01em',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {team?.name || 'Team'}
        </div>
        <div
          style={{
            fontSize: 12,
            color: 'var(--text-muted)',
            marginTop: 2,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {team?.hackathonName || 'Hackathon'}
        </div>
      </div>

      {/* ═══ Invite Code — 40px ═══ */}
      <div style={{ padding: '0 12px', flexShrink: 0 }}>
        <InviteCode
          code={team?.inviteCode || '------'}
          style={{ width: '100%', fontSize: 13 }}
        />
      </div>

      <div style={{ padding: '12px 0', flexShrink: 0 }}>
        <Divider />
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px 8px',
          minHeight: 0,
        }}
      >
        {/* ═══ Modules / Tools ═══ */}
        {team?._id && (
          <div style={{ marginBottom: 24 }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase' as const,
                color: 'var(--text-muted)',
                padding: '0 10px',
                marginBottom: 6,
              }}
            >
              Tools
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <ToolItem icon={<LayoutDashboard size={15} />} label="Kanban Board" active={isToolActive('kanban')} href={`/workspace/${team._id}/kanban`} />
              <ToolItem icon={<Folder size={15} />} label="Files" active={isToolActive('files')} href={`/workspace/${team._id}/files`} />
              {!user?.isMentor && <ToolItem icon={<Shield size={15} />} label="Team Vault" active={isToolActive('vault')} href={`/workspace/${team._id}/vault`} />}
              <ToolItem icon={<PenTool size={15} />} label="Whiteboard" active={isToolActive('whiteboard')} href={`/workspace/${team._id}/whiteboard`} />
            </div>
          </div>
        )}

        {/* ═══ Team Section ═══ */}
        {team?._id && (
          <div style={{ marginBottom: 24 }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase' as const,
                color: 'var(--text-muted)',
                padding: '0 10px',
                marginBottom: 6,
              }}
            >
              Team
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <ToolItem icon={<Globe size={15} />} label="Team Listing" active={isToolActive('explore-settings')} href={`/workspace/${team._id}/explore-settings`} />
              <ToolItem icon={<Award size={15} />} label="Mentors" active={isToolActive('mentors')} href={`/workspace/${team._id}/mentors`} />
              <ToolItem icon={<Rocket size={15} />} label="Submit Project" active={isToolActive('submit')} href={`/workspace/${team._id}/submit`} />
            </div>
          </div>
        )}

        {/* ═══ Members Section ═══ */}
        {team?.members && team.members.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase' as const,
                color: 'var(--text-muted)',
                padding: '0 10px',
                marginBottom: 6,
              }}
            >
              Members
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {team.members.map((m) => (
                <div key={m._id || m.id} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  height: 32, padding: '0 10px', borderRadius: 'var(--radius-md)',
                }}>
                  <Avatar name={m.name || 'U'} src={m.avatar} size="sm" online={m.isOnline} />
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                    {m.name}
                  </span>
                  {(typeof team.leaderId === 'string' ? team.leaderId : team.leaderId?._id || team.leaderId?.id) === String(m._id || m.id) && (
                     <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>👑</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ Mentors Section ═══ */}
        {team?.mentors && team.mentors.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase' as const,
                color: 'var(--accent)',
                padding: '0 10px',
                marginBottom: 6,
              }}
            >
              Mentors
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {team.mentors.map((m: any) => (
                <div key={m._id} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  height: 32, padding: '0 10px', borderRadius: 'var(--radius-md)',
                  backgroundColor: 'rgba(226, 201, 126, 0.04)'
                }}>
                  <Avatar name={m.name || 'M'} src={m.avatar} size="sm" isMentor />
                  <span style={{ fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                    {m.name}
                  </span>
                  <Badge variant="gold" style={{ fontSize: 8, padding: '1px 4px' }}>Expert</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat Channels */}
        {chatChannels.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 10px', marginBottom: 4 }}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase' as const,
                  color: 'var(--text-muted)',
                }}
              >
                Channels
              </div>
              <Button variant="ghost" size="sm" iconOnly onClick={() => startCreate('chat')} title="Create channel" style={{ width: 24, height: 24 }}>
                <Plus size={14} />
              </Button>
            </div>
            {renderCreateRow('chat')}
            {chatChannels.map((ch) => (
              editingId === ch._id ? (
                <div key={ch._id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px', height: 32 }}>
                  <Input value={editName} onChange={(e) => setEditName(e.target.value)} style={{ height: 32, fontSize: 13 }} />
                  <Button variant="ghost" size="sm" iconOnly onClick={submitEdit} disabled={!editName.trim() || isEditing} title="Save">
                    <Check size={14} />
                  </Button>
                  <Button variant="ghost" size="sm" iconOnly onClick={cancelEdit} disabled={isEditing} title="Cancel">
                    <X size={14} />
                  </Button>
                </div>
              ) : (
                <ChannelItem
                  key={ch._id}
                  name={ch.name}
                  type={getChannelItemType(ch)}
                  active={ch._id === activeChannelId}
                  onClick={() => handleChannelClick(ch._id)}
                >
                  {isLeader && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        title="Rename"
                        style={{ width: 24, height: 24 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(ch);
                        }}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        title="Delete"
                        style={{ width: 24, height: 24, color: 'var(--danger)' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          submitDelete(ch._id);
                        }}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  )}
                </ChannelItem>
              )
            ))}
          </div>
        )}

        {/* Doc Channels */}
        {docChannels.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 10px', marginBottom: 4 }}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase' as const,
                  color: 'var(--text-muted)',
                }}
              >
                Documents
              </div>
              <Button variant="ghost" size="sm" iconOnly onClick={() => startCreate('doc')} title="Create document" style={{ width: 24, height: 24 }}>
                <Plus size={14} />
              </Button>
            </div>
            {renderCreateRow('doc')}
            {docChannels.map((ch) => (
              editingId === ch._id ? (
                <div key={ch._id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px', height: 32 }}>
                  <Input value={editName} onChange={(e) => setEditName(e.target.value)} style={{ height: 32, fontSize: 13 }} />
                  <Button variant="ghost" size="sm" iconOnly onClick={submitEdit} disabled={!editName.trim() || isEditing} title="Save">
                    <Check size={14} />
                  </Button>
                  <Button variant="ghost" size="sm" iconOnly onClick={cancelEdit} disabled={isEditing} title="Cancel">
                    <X size={14} />
                  </Button>
                </div>
              ) : (
                <ChannelItem
                  key={ch._id}
                  name={ch.name}
                  type={getChannelItemType(ch)}
                  active={ch._id === activeChannelId}
                  onClick={() => handleChannelClick(ch._id)}
                >
                  {isLeader && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        title="Rename"
                        style={{ width: 24, height: 24 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(ch);
                        }}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        iconOnly
                        title="Delete"
                        style={{ width: 24, height: 24, color: 'var(--danger)' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          submitDelete(ch._id);
                        }}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  )}
                </ChannelItem>
              )
            ))}
          </div>
        )}

        {/* Private Channels */}
        {privateChannels.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase' as const,
                color: 'var(--text-muted)',
                padding: '0 10px',
                marginBottom: 4,
              }}
            >
              Private
            </div>
            {privateChannels.map((ch) => (
              <ChannelItem
                key={ch._id}
                name={ch.name}
                type="private"
                active={ch._id === activeChannelId}
                onClick={() => handleChannelClick(ch._id)}
              />
            ))}
          </div>
        )}
      </div>

      <div style={{ flexShrink: 0 }}>
        <Divider />
      </div>

      {/* ═══ User Footer — 52px ═══ */}
      <div
        style={{
          height: 52,
          padding: '0 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <Avatar name={user?.name || ''} size="sm" online />
        <span
          style={{
            flex: 1,
            fontSize: 13,
            fontWeight: 500,
            color: 'var(--text-primary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            minWidth: 0,
          }}
        >
          {user?.name || 'User'}
        </span>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          onClick={handleLogout}
          title="Log out"
          style={{ width: 28, height: 28 }}
        >
          <LogOut size={14} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          title="Settings"
          style={{ width: 28, height: 28 }}
        >
          <Settings size={14} />
        </Button>
      </div>
    </aside>
  );
}
