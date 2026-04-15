'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { PanelRightClose, PanelRightOpen, FileIcon, UploadCloud, Folder } from 'lucide-react';
import { useUIStore } from '@/lib/stores/uiStore';
import { useChatStore } from '@/lib/stores/chatStore';
import { useTeamStore } from '@/lib/stores/teamStore';
import AIPanel from '@/components/workspace/AIPanel';
import { Button, Avatar, Input } from '@/components/ui';
import { getProxyDownloadUrl } from '@/lib/utils';

interface FileRecord {
  id: string;
  name: string;
  channelId: string;
  channelName: string;
  uploaderName: string;
  date: string;
  url: string;
}

export default function FilesPage() {
  const params = useParams();
  const teamId = params.teamId as string;

  const isAIPanelOpen = useUIStore((s) => s.isAIPanelOpen);
  const toggleAIPanel = useUIStore((s) => s.toggleAIPanel);
  const activeChannelId = useChatStore((s) => s.activeChannelId);
  const channels = useTeamStore((s) => s.channels);
  const addChannel = useTeamStore((s) => s.addChannel);

  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  const channelsById = useMemo(() => {
    return channels.reduce((acc, ch) => {
      acc[ch._id] = ch.name;
      return acc;
    }, {} as Record<string, string>);
  }, [channels]);

  useEffect(() => {
    if (!teamId) return;
    import('@/lib/api').then(({ files: filesApi }) => {
      filesApi.list(teamId).then(res => {
         if (res.data.files) {
            type ServerFileItem = {
              id: string;
              channelId?: string;
              fileUrl: string;
              fileName: string;
              uploader: string;
              uploadedAt: string;
            };
            const flattened: FileRecord[] = [];
            Object.entries(res.data.files as Record<string, ServerFileItem[]>).forEach(([chName, items]) => {
               items.forEach(item => {
                  flattened.push({
                    id: item.id,
                    name: item.fileName,
                    channelId: String(item.channelId || ''),
                    channelName: chName,
                    uploaderName: item.uploader,
                    date: new Date(item.uploadedAt).toLocaleString(),
                    url: item.fileUrl
                  });
               });
            });
            setFiles(flattened);
         }
      }).catch(console.error);
    });
  }, [teamId]);

  const handleUpload = useCallback(async (file: File) => {
    if (!activeChannelId) {
      alert("Please select a channel in the sidebar before uploading files.");
      return;
    }
    try {
      const { files: filesApi } = await import('@/lib/api');
      const res = await filesApi.upload(file, activeChannelId);

      const channelName = channelsById[activeChannelId] || 'unknown';

      const newRecord: FileRecord = {
        id: res.data?.messageId || Math.random().toString(),
        name: res.data?.fileName || file.name,
        channelId: activeChannelId,
        channelName,
        uploaderName: 'You',
        date: new Date().toLocaleString(),
        url: res.data?.url || ''
      };
      setFiles((prev) => [newRecord, ...prev]);
    } catch (err) {
      console.error("Upload failed", err);
    }
  }, [activeChannelId, channelsById]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUpload(e.dataTransfer.files[0]);
    }
  }, [handleUpload]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleUpload(e.target.files[0]);
    }
  };

  const handleCreateCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;
    setIsCreatingCategory(true);
    try {
      const { channels: channelsApi } = await import('@/lib/api');
      const res = await channelsApi.create({ name, type: 'chat' });
      if (res?.data?.channel?._id) {
        addChannel(res.data.channel);
        setNewCategoryName('');
      }
    } catch (err) {
      console.error('Failed to create category', err);
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleMoveFile = async (fileId: string, targetChannelId: string) => {
    if (!targetChannelId) return;
    try {
      const { files: filesApi } = await import('@/lib/api');
      await filesApi.move(fileId, targetChannelId);

      const targetName = channelsById[targetChannelId] || 'unknown';
      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId
            ? { ...f, channelId: targetChannelId, channelName: targetName }
            : f
        )
      );
    } catch (err) {
      console.error('Failed to move file', err);
    }
  };

  // Group files by channel
  const filesByChannel = files.reduce((acc, file) => {
    if (!acc[file.channelName]) acc[file.channelName] = [];
    acc[file.channelName].push(file);
    return acc;
  }, {} as Record<string, FileRecord[]>);

  return (
    <>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, backgroundColor: 'var(--bg-base)' }}>
        {/* ── Top Bar ── */}
        <div style={{ height: 52, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Folder size={14} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>Files</span>
          </div>
          <div>
            <Button variant="ghost" size="sm" iconOnly onClick={toggleAIPanel} title={isAIPanelOpen ? 'Close AI panel' : 'Open AI panel'}>
              {isAIPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            </Button>
          </div>
        </div>

        {/* ── Main Area ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 32 }}>
          
          {/* Upload Zone */}
          <div 
             onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
             style={{
               border: `1px dashed ${dragActive ? 'var(--accent)' : 'var(--border-default)'}`,
               borderRadius: 'var(--radius-lg)',
               backgroundColor: dragActive ? 'var(--accent-dim)' : 'var(--bg-surface)',
               padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
               transition: 'all 150ms ease'
             }}
          >
            <UploadCloud size={32} style={{ color: 'var(--accent)', marginBottom: 16 }} />
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>
              Drag and drop files here
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              Files will be available to your entire team
            </span>
            <label>
               <input type="file" hidden onChange={handleChange} />
               <Button variant="secondary" size="sm" style={{ pointerEvents: 'none' }}>Browse files</Button>
            </label>
          </div>

          {/* Create Category */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ width: 180, fontSize: 13, color: 'var(--text-secondary)' }}>Create category</div>
            <div style={{ flex: 1, maxWidth: 360 }}>
              <Input
                placeholder="e.g. Design, PPT, Research"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCreateCategory}
              disabled={!newCategoryName.trim() || isCreatingCategory}
              style={{ width: 120 }}
            >
              {isCreatingCategory ? 'Creating...' : 'Create'}
            </Button>
          </div>

          {/* File Lists grouped by channel */}
          <div>
            {Object.entries(filesByChannel).map(([channel, channelFiles]) => (
              <div key={channel} style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.05em', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ color: 'var(--ch-chat)' }}>#</span> {channel}
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {channelFiles.map(file => (
                    <div key={file.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 16px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
                      <FileIcon size={20} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {file.name}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                           <Avatar name={file.uploaderName} size="sm" style={{ width: 14, height: 14, fontSize: 8 }} />
                           {file.uploaderName} • {file.date}
                        </div>
                      </div>
                      <select
                        value={file.channelId}
                        onChange={(e) => handleMoveFile(file.id, e.target.value)}
                        style={{
                          height: 32,
                          padding: '0 10px',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                          fontSize: 12,
                          maxWidth: 180,
                        }}
                        title="Move to category"
                      >
                        {channels.map((ch) => (
                          <option key={ch._id} value={ch._id}>
                            {ch.name}
                          </option>
                        ))}
                      </select>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => {
                          const downloadUrl = getProxyDownloadUrl(file.id);
                          window.location.href = downloadUrl;
                        }}
                      >
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══ AI Right Panel ═══ */}
      <div style={{ width: isAIPanelOpen ? 320 : 0, flexShrink: 0, backgroundColor: 'var(--bg-surface)', borderLeft: isAIPanelOpen ? '1px solid var(--border-subtle)' : 'none', overflow: 'hidden', transition: 'width 150ms ease' }}>
        <div style={{ width: 320, height: '100%' }}>
          <AIPanel />
        </div>
      </div>
    </>
  );
}
