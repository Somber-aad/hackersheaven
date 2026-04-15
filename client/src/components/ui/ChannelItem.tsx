'use client';

import { type HTMLAttributes, type ReactNode } from 'react';
import { Badge } from './Badge';

export type ChannelType = 'chat' | 'doc' | 'private';

export interface ChannelItemProps extends HTMLAttributes<HTMLDivElement> {
  name: string;
  type: ChannelType;
  active?: boolean;
  unreadCount?: number;
  className?: string;
  children?: ReactNode;
}

const dotColors: Record<ChannelType, string> = {
  chat: 'var(--ch-chat)',
  doc: 'var(--ch-doc)',
  private: 'var(--ch-private)',
};

const prefixChar: Record<ChannelType, string> = {
  chat: '#',
  doc: 'P',
  private: 'L',
};

export function ChannelItem({
  name,
  type,
  active = false,
  unreadCount = 0,
  className = '',
  style,
  children,
  ...props
}: ChannelItemProps) {
  const container: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    height: 32,
    borderRadius: 'var(--radius-sm)',
    padding: active ? '0 10px 0 8px' : '0 10px',
    cursor: 'pointer',
    backgroundColor: active ? 'var(--accent-dim)' : 'transparent',
    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
    borderLeft: active ? '2px solid var(--accent)' : '2px solid transparent',
    transition: 'all 150ms ease',
    ...style,
  };

  const dotStyle: React.CSSProperties = {
    width: 6,
    height: 6,
    borderRadius: '50%',
    backgroundColor: dotColors[type],
    flexShrink: 0,
  };

  const prefixStyle: React.CSSProperties = {
    color: 'var(--text-muted)',
    fontSize: 13,
    fontWeight: 500,
    flexShrink: 0,
  };

  const nameStyle: React.CSSProperties = {
    fontSize: 14,
    fontWeight: active ? 500 : 400,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
    minWidth: 0,
  };

  return (
    <div
      className={className}
      style={container}
      onMouseEnter={(e) => {
        if (!active) {
          const el = e.currentTarget;
          el.style.backgroundColor = 'var(--bg-elevated)';
          el.style.color = 'var(--text-primary)';
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          const el = e.currentTarget;
          el.style.backgroundColor = 'transparent';
          el.style.color = 'var(--text-secondary)';
        }
      }}
      {...props}
    >
      <span style={dotStyle} />
      <span style={prefixStyle}>{prefixChar[type]}</span>
      <span style={nameStyle}>{name}</span>
      {unreadCount > 0 && (
        <Badge variant="gold" style={{ fontSize: 10, height: 16, padding: '0 6px' }}>
          {unreadCount}
        </Badge>
      )}
      {children}
    </div>
  );
}
