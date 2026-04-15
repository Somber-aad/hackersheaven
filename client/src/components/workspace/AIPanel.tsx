'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Send, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useTeamStore } from '@/lib/stores/teamStore';
import { ai } from '@/lib/api';
import { Button } from '@/components/ui';

interface AIMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AIChatSummary {
  _id: string;
  title?: string;
  updatedAt?: string;
  createdAt?: string;
}

const quickChips = [
  'Review my problem statement',
  'What should we cut for MVP?',
  'Are we ready to submit?',
];

export default function AIPanel() {
  const team = useTeamStore((s) => s.team);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [chats, setChats] = useState<AIChatSummary[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>('');
  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!team?._id) return;
    let cancelled = false;

    (async () => {
      setLoadingChats(true);
      try {
        const res = await ai.listChats(team._id);
        const list: AIChatSummary[] = Array.isArray(res.data?.chats) ? res.data.chats : [];
        if (cancelled) return;
        setChats(list);

        let nextActive = list[0]?._id || '';
        if (!nextActive) {
          const created = await ai.createChat(team._id);
          if (cancelled) return;
          const createdChat: AIChatSummary = created.data?.chat;
          if (createdChat?._id) {
            setChats([createdChat]);
            nextActive = createdChat._id;
          }
        }

        setActiveChatId(nextActive);
      } catch {
        if (!cancelled) {
          setChats([]);
          setActiveChatId('');
          setMessages([]);
        }
      } finally {
        if (!cancelled) setLoadingChats(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [team?._id]);

  useEffect(() => {
    if (!team?._id || !activeChatId) return;
    let cancelled = false;

    (async () => {
      setLoadingChat(true);
      setMessages([]);
      try {
        const res = await ai.getChat(activeChatId);
        if (cancelled) return;
        const rawMessages = Array.isArray(res.data?.chat?.messages) ? res.data.chat.messages : [];
        const next: AIMessage[] = rawMessages
          .filter((m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .map((m: any) => ({ role: m.role as 'user' | 'assistant', content: m.content as string }));
        setMessages(next);
      } catch {
        if (!cancelled) setMessages([]);
      } finally {
        if (!cancelled) setLoadingChat(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [team?._id, activeChatId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || streaming) return;

      if (!team?._id) return;

      // Ensure we have an active chat session
      let chatId = activeChatId;
      if (!chatId) {
        try {
          const created = await ai.createChat(team._id);
          const createdChat: AIChatSummary = created.data?.chat;
          if (createdChat?._id) {
            chatId = createdChat._id;
            setChats((prev) => [createdChat, ...prev]);
            setActiveChatId(createdChat._id);
          }
        } catch {
          return;
        }
      }

      const userMsg: AIMessage = { role: 'user', content: trimmed };
      setMessages((prev) => [...prev, userMsg, { role: 'assistant', content: '' }]);
      setInput('');
      setStreaming(true);

      try {
        const context = {
          projectTitle: team?.projectTitle || team?.name,
          problemStatement: team?.projectTagline,
        };
        const response = await ai.chatStream({ teamId: team._id, chatId, message: trimmed, context });
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();

        if (!reader) throw new Error('No reader');

        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          buffer += chunk;

          /* ── Parse SSE chunks ── */
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmedLine = line.trim();
            if (!trimmedLine) continue;

            /* Handle data: prefix (SSE format) */
            let content = trimmedLine;
            if (content.startsWith('data: ')) {
              content = content.slice(6);
            }
            if (content === '[DONE]') continue;

            /* Try parsing as JSON */
            try {
              const parsed = JSON.parse(content);
              if (parsed?.chatId && typeof parsed.chatId === 'string' && !activeChatId) {
                setActiveChatId(parsed.chatId);
              }
              const token = parsed.choices?.[0]?.delta?.content
                || parsed.content
                || parsed.text
                || parsed.token
                || '';
              if (token) {
                setMessages((prev) => {
                  const next = [...prev];
                  const last = next[next.length - 1];
                  if (last.role === 'assistant') {
                    next[next.length - 1] = { ...last, content: last.content + token };
                  }
                  return next;
                });
              }
            } catch {
              /* If not JSON, treat as plain text token */
              if (content && content !== '[DONE]') {
                setMessages((prev) => {
                  const next = [...prev];
                  const last = next[next.length - 1];
                  if (last.role === 'assistant') {
                    next[next.length - 1] = { ...last, content: last.content + content };
                  }
                  return next;
                });
              }
            }
          }
        }
      } catch {
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last.role === 'assistant' && !last.content) {
            next[next.length - 1] = { ...last, content: 'Sorry, I couldn\'t process that. Try again.' };
          }
          return next;
        });
      } finally {
        setStreaming(false);

        // Refresh chat list so updatedAt/title stay in sync
        try {
          const res = await ai.listChats(team._id);
          const list: AIChatSummary[] = Array.isArray(res.data?.chats) ? res.data.chats : [];
          setChats(list);
        } catch {
          // ignore
        }
      }
    },
    [streaming, team, activeChatId]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(input);
      }
    },
    [sendMessage, input]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* ═══ Header ═══ */}
      <div
        style={{
          minHeight: 52,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          padding: '10px 16px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <Bot size={16} style={{ color: 'var(--accent)' }} />
        <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>
          AI mentor
        </span>
        <div
          style={{
            marginLeft: 'auto',
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            justifyContent: 'flex-end',
            flex: '1 1 220px',
            flexWrap: 'wrap',
          }}
        >
          <select
            value={activeChatId}
            disabled={loadingChats || streaming || chats.length === 0}
            onChange={(e) => {
              if (streaming) return;
              setActiveChatId(e.target.value);
            }}
            style={{
              height: 28,
              flex: '1 1 220px',
              minWidth: 160,
              maxWidth: 320,
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              padding: '0 8px',
              fontSize: 12,
              outline: 'none',
            }}
          >
            {chats.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title || 'New chat'}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            size="sm"
            disabled={streaming || !team?._id}
            onClick={async () => {
              if (!team?._id || streaming) return;
              try {
                const created = await ai.createChat(team._id);
                const createdChat: AIChatSummary = created.data?.chat;
                if (createdChat?._id) {
                  setChats((prev) => [createdChat, ...prev]);
                  setActiveChatId(createdChat._id);
                  setMessages([]);
                  setInput('');
                }
              } catch {
                // ignore
              }
            }}
            style={{ flexShrink: 0 }}
          >
            New chat
          </Button>
        </div>
      </div>

      {/* ═══ Messages ═══ */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16, minHeight: 0 }}>
        {messages.length === 0 && !loadingChat && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
            <Bot size={40} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)' }}>
              Ask your mentor anything
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', maxWidth: 220 }}>
              Get help with your hackathon project — architecture, debugging, scope.
            </span>
          </div>
        )}

        {loadingChat && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: 13 }}>
            Loading chat…
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              marginBottom: 16,
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            {msg.role === 'user' ? (
              /* User message — right aligned */
              <div
                style={{
                  maxWidth: '85%',
                  backgroundColor: 'var(--accent-dim)',
                  border: '1px solid var(--accent-border)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '10px 14px',
                  fontSize: 14,
                  lineHeight: 1.6,
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {msg.content}
              </div>
            ) : (
              /* AI response — left aligned, markdown */
              <div
                style={{
                  maxWidth: '95%',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '10px 14px',
                  fontSize: 14,
                  lineHeight: 1.6,
                  color: 'var(--text-primary)',
                }}
                className="ai-markdown"
              >
                <ReactMarkdown>{msg.content}</ReactMarkdown>
                {/* Streaming cursor */}
                {streaming && i === messages.length - 1 && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 2,
                      height: 14,
                      backgroundColor: 'var(--accent)',
                      marginLeft: 2,
                      verticalAlign: 'text-bottom',
                      animation: 'cursor-blink 0.8s infinite',
                    }}
                  />
                )}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* ═══ Quick Chips ═══ */}
      <div style={{ padding: '0 16px 8px', display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
        {quickChips.map((chip) => (
          <Button
            key={chip}
            variant="secondary"
            size="sm"
            disabled={streaming}
            onClick={() => sendMessage(chip)}
            style={{
              height: 26,
              padding: '0 10px',
              fontSize: 12,
              fontWeight: 600,
              borderRadius: 'var(--radius-full)',
            }}
          >
            {chip}
          </Button>
        ))}
      </div>

      {/* ═══ Input ═══ */}
      <div style={{ padding: '8px 16px 16px', flexShrink: 0 }}>
        <div
          style={{
            position: 'relative',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything..."
            disabled={streaming}
            style={{
              width: '100%', height: 40, padding: '0 44px 0 14px',
              backgroundColor: 'transparent', border: 'none', outline: 'none',
              fontSize: 13, color: 'var(--text-primary)', fontFamily: 'inherit',
            }}
          />
          <Button
            variant="primary"
            size="sm"
            iconOnly
            disabled={!input.trim() || streaming}
            onClick={() => sendMessage(input)}
            style={{ position: 'absolute', right: 6, top: 6, width: 28, height: 28 }}
          >
            <Send size={13} />
          </Button>
        </div>
      </div>
    </div>
  );
}
