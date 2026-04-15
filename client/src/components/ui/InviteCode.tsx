'use client';

import { useState, useCallback, type HTMLAttributes } from 'react';
import { Copy, Check } from 'lucide-react';

export interface InviteCodeProps extends HTMLAttributes<HTMLDivElement> {
  code: string;
  className?: string;
}

function formatCode(code: string): string {
  if (code.length <= 3) return code;
  const mid = Math.ceil(code.length / 2);
  return `${code.slice(0, mid)} · ${code.slice(mid)}`;
}

export function InviteCode({ code, className = '', style, ...props }: InviteCodeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [code]);

  const container: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    fontFamily: "var(--font-jetbrains-mono), 'JetBrains Mono', monospace",
    fontSize: 15,
    letterSpacing: '0.15em',
    color: 'var(--accent)',
    backgroundColor: 'var(--accent-dim)',
    border: '1px solid var(--accent-border)',
    borderRadius: 'var(--radius-md)',
    padding: '8px 14px',
    ...style,
  };

  const btnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    borderRadius: 'var(--radius-sm)',
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--accent)',
    cursor: 'pointer',
    padding: 0,
    marginLeft: 'auto',
    flexShrink: 0,
    transition: 'background-color 150ms ease',
  };

  return (
    <div className={className} style={container} {...props}>
      <span>{formatCode(code)}</span>
      <button
        onClick={handleCopy}
        style={btnStyle}
        title="Copy invite code"
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-border)';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
        }}
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
      </button>
    </div>
  );
}
