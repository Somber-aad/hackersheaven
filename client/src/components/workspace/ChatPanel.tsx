'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Send, Paperclip, Smile, FileIcon, Download } from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import { getSocket } from '@/lib/socket';
import { useChatStore } from '@/lib/stores/chatStore';
import { useAuthStore } from '@/lib/stores/authStore';
import { Avatar, Button } from '@/components/ui';
import { files as filesApi } from '@/lib/api';
import { getProxyDownloadUrl } from '@/lib/utils';
import type { Channel, Message, User } from '@/types';

interface ChatPanelProps {
  channel: Channel;
}

/* ── Helpers ── */
function formatTime(date: string) {
  const d = new Date(date);
  if (isToday(d)) return format(d, 'h:mm a');
  if (isYesterday(d)) return `Yesterday ${format(d, 'h:mm a')}`;
  return format(d, 'MMM d, h:mm a');
}

function isSameGroup(prev: Message | null, curr: Message): boolean {
  if (!prev) return false;
  const prevId = typeof prev.userId === 'object' ? (prev.userId as User)._id || (prev.userId as User).id : prev.userId;
  const currId = typeof curr.userId === 'object' ? (curr.userId as User)._id || (curr.userId as User).id : curr.userId;
  if (prevId !== currId) return false;
  const diff = new Date(curr.createdAt).getTime() - new Date(prev.createdAt).getTime();
  return diff < 5 * 60 * 1000;
}

function getUserName(msg: Message): string {
  if (typeof msg.userId === 'object') return (msg.userId as User).name || 'Unknown';
  return 'Unknown';
}

export default function ChatPanel({ channel }: ChatPanelProps) {
  const user = useAuthStore((s) => s.user);
  const { messages, setMessages, addMessage, updateMessage } = useChatStore();
  const channelMessages = messages[channel._id] || [];

  const [text, setText] = useState('');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ── Scroll to bottom ── */
  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(scrollToBottom, [channelMessages.length, scrollToBottom]);

  /* ── Socket: load history + listen for new messages ── */
  useEffect(() => {
    const socket = getSocket();

    const handleHistory = (data: { channelId: string; messages: Message[] }) => {
      if (data.channelId === channel._id) setMessages(channel._id, data.messages);
    };
    const handleNew = (msg: Message) => {
      if (msg.channelId === channel._id) addMessage(channel._id, msg);
    };
    const handleUpdated = (msg: Message) => {
      if (msg.channelId === channel._id) updateMessage(channel._id, msg._id, msg);
    };
    const handleTyping = (data: { channelId: string; userName: string }) => {
      if (data.channelId === channel._id) {
        setTypingUsers((prev) => [...new Set([...prev, data.userName])]);
        setTimeout(() => {
          setTypingUsers((prev) => prev.filter((n) => n !== data.userName));
        }, 3000);
      }
    };

    socket.on('channel:history', handleHistory);
    socket.on('message:new', handleNew);
    socket.on('message:updated', handleUpdated);
    socket.on('typing:update', handleTyping);

    // Emit channel join ONLY AFTER listeners are securely attached
    socket.emit('channel:join', { channelId: channel._id });

    return () => {
      socket.off('channel:history', handleHistory);
      socket.off('message:new', handleNew);
      socket.off('message:updated', handleUpdated);
      socket.off('typing:update', handleTyping);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel._id]);

  /* ── Send message ── */
  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const socket = getSocket();
    socket.emit('message:send', { channelId: channel._id, content: trimmed, type: 'text' });
    setText('');
    if (textareaRef.current) textareaRef.current.style.height = '44px';
  }, [text, channel._id]);

  /* ── Typing indicator ── */
  const handleTypingEmit = useCallback(() => {
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    const socket = getSocket();
    socket.emit('typing:start', { channelId: channel._id });
    typingTimeout.current = setTimeout(() => {
      socket.emit('typing:stop', { channelId: channel._id });
    }, 2000);
  }, [channel._id]);

  /* ── React to message ── */
  const handleReact = useCallback((messageId: string, emoji: string) => {
    const socket = getSocket();
    socket.emit('message:react', { messageId, emoji });
  }, []);

  /* ── File upload ── */
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await filesApi.upload(file, channel._id);
    } catch { /* silent */ }
    e.target.value = '';
  }, [channel._id]);

  /* ── Auto-resize textarea ── */
  const handleTextareaInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    handleTypingEmit();
    const el = e.target;
    el.style.height = '44px';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }, [handleTypingEmit]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* ═══ Messages Area ═══ */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 20px',
          minHeight: 0,
        }}
      >
        {channelMessages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
            <Send size={40} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)' }}>No messages yet</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Say hello to your team.</span>
          </div>
        )}

        {channelMessages.map((msg, i) => {
          const prev = i > 0 ? channelMessages[i - 1] : null;
          const grouped = isSameGroup(prev, msg);
          const userName = getUserName(msg);
          const isFile = msg.type === 'file';

          return (
            <div
              key={msg._id}
              style={{
                marginTop: grouped ? 2 : i > 0 ? 16 : 0,
                display: 'flex',
                gap: 12,
                position: 'relative',
              }}
              className="msg-row"
            >
              {/* Avatar / indent */}
              <div style={{ width: 32, flexShrink: 0 }}>
                {!grouped && <Avatar name={userName} size="md" />}
              </div>

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                {/* Name + timestamp (first in group only) */}
                {!grouped && (
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>
                      {userName}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {formatTime(msg.createdAt)}
                    </span>
                  </div>
                )}

                {/* Message body */}
                {isFile ? (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '10px 14px',
                      maxWidth: 360,
                    }}
                  >
                    <FileIcon size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {msg.fileName || 'File'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {msg.fileType || 'file'}
                      </div>
                    </div>
                    {msg.fileUrl && (
                      <a 
                        href={getProxyDownloadUrl(msg._id)} 
                        target="_blank" 
                        rel="noreferrer" 
                        download={msg.fileName || 'file'}
                        style={{ color: 'var(--accent)', flexShrink: 0 }}
                      >
                        <Download size={14} />
                      </a>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-primary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {msg.content}
                  </div>
                )}

                {/* Reactions */}
                {msg.reactions && msg.reactions.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                    {msg.reactions.map((r) => {
                      const isActive = r.users.some((u) => {
                        const uid = typeof u === 'object' ? (u as User)._id || (u as User).id : u;
                        return uid === user?.id || uid === user?._id;
                      });
                      return (
                        <button
                          key={r.emoji}
                          onClick={() => handleReact(msg._id, r.emoji)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '2px 8px', fontSize: 12, borderRadius: 'var(--radius-full)',
                            backgroundColor: isActive ? 'var(--accent-dim)' : 'var(--bg-elevated)',
                            border: `1px solid ${isActive ? 'var(--accent)' : 'var(--border-subtle)'}`,
                            color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                            cursor: 'pointer', fontFamily: 'inherit', transition: 'all 150ms ease',
                          }}
                        >
                          {r.emoji} {r.users.length}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => handleReact(msg._id, '👍')}
                      style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 24, height: 24, borderRadius: 'var(--radius-full)', border: 'none',
                        backgroundColor: 'transparent', cursor: 'pointer', color: 'var(--text-muted)',
                        fontSize: 12, fontFamily: 'inherit',
                      }}
                    >
                      <Smile size={12} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, paddingLeft: 44 }}>
            <div style={{ display: 'flex', gap: 3 }}>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--accent)',
                    animation: `typing-pulse 1.2s ease-in-out infinite`,
                    animationDelay: `${i * 0.2}s`,
                  }}
                />
              ))}
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* ═══ Input Area ═══ */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', padding: 16, flexShrink: 0 }}>
        <div
          style={{
            position: 'relative',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
          }}
        >
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextareaInput}
            onKeyDown={handleKeyDown}
            placeholder={`Message #${channel.name}`}
            rows={1}
            style={{
              width: '100%', minHeight: 44, maxHeight: 160, padding: '12px 80px 12px 14px',
              backgroundColor: 'transparent', border: 'none', outline: 'none', resize: 'none',
              fontSize: 14, color: 'var(--text-primary)', fontFamily: 'inherit', lineHeight: 1.5,
            }}
          />
          <div style={{ position: 'absolute', right: 8, bottom: 8, display: 'flex', gap: 4 }}>
            <input ref={fileInputRef} type="file" hidden onChange={handleFileUpload} />
            <Button variant="ghost" size="sm" iconOnly onClick={() => fileInputRef.current?.click()} style={{ width: 28, height: 28 }}>
              <Paperclip size={14} />
            </Button>
            <Button variant="primary" size="sm" iconOnly onClick={handleSend} disabled={!text.trim()} style={{ width: 28, height: 28 }}>
              <Send size={14} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
