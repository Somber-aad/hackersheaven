'use client';

import { type HTMLAttributes } from 'react';

export interface DividerProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
  className?: string;
}

export function Divider({ label, className = '', style, ...props }: DividerProps) {
  if (!label) {
    return (
      <div
        className={className}
        style={{
          height: 1,
          backgroundColor: 'var(--border-subtle)',
          margin: 0,
          ...style,
        }}
        {...props}
      />
    );
  }

  const wrapper: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    margin: 0,
    ...style,
  };

  const line: React.CSSProperties = {
    flex: 1,
    height: 1,
    backgroundColor: 'var(--border-subtle)',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-surface)',
    padding: '0 8px',
    whiteSpace: 'nowrap',
  };

  return (
    <div className={className} style={wrapper} {...props}>
      <div style={line} />
      <span style={labelStyle}>{label}</span>
      <div style={line} />
    </div>
  );
}
