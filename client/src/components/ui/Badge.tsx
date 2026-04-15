'use client';

import { type HTMLAttributes, type ReactNode } from 'react';

export type BadgeVariant = 'default' | 'gold' | 'success' | 'danger' | 'info' | 'chat' | 'doc' | 'private' | 'primary' | 'secondary' | 'ghost';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children?: ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, React.CSSProperties> = {
  default: {
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
  },
  gold: {
    backgroundColor: 'var(--accent-dim)',
    color: 'var(--accent)',
    border: '1px solid var(--accent-border)',
  },
  success: {
    backgroundColor: 'var(--success-dim)',
    color: 'var(--success)',
    border: '1px solid var(--success-border)',
  },
  danger: {
    backgroundColor: 'var(--danger-dim)',
    color: 'var(--danger)',
    border: '1px solid var(--danger-border)',
  },
  info: {
    backgroundColor: 'var(--info-dim)',
    color: 'var(--info)',
    border: '1px solid var(--info-border)',
  },
  chat: {
    backgroundColor: '#60A5FA12',
    color: '#60A5FA',
    border: '1px solid #60A5FA30',
  },
  doc: {
    backgroundColor: '#10B98112',
    color: '#10B981',
    border: '1px solid #10B98130',
  },
  private: {
    backgroundColor: 'var(--accent-dim)',
    color: 'var(--accent)',
    border: '1px solid var(--accent-border)',
  },
  primary: {
    backgroundColor: 'var(--primary)',
    color: '#FFFFFF',
    border: '1px solid transparent',
  },
  secondary: {
    backgroundColor: 'var(--bg-surface)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
  },
  ghost: {
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
  },
};

export function Badge({ variant = 'default', className = '', style, children, ...props }: BadgeProps) {
  const base: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    height: 20,
    padding: '0 8px',
    fontSize: 11,
    fontWeight: 500,
    lineHeight: 1,
    borderRadius: 'var(--radius-full)',
    whiteSpace: 'nowrap',
    ...variantStyles[variant],
    ...style,
  };

  return (
    <span className={className} style={base} {...props}>
      {children}
    </span>
  );
}
