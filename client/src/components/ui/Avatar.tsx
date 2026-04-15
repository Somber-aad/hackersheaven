'use client';

import { type HTMLAttributes } from 'react';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  name?: string;
  src?: string | null;
  size?: AvatarSize;
  online?: boolean;
  isMentor?: boolean;
  className?: string;
}

const sizeMap: Record<AvatarSize, number> = {
  sm: 24,
  md: 32,
  lg: 40,
  xl: 48,
};

const fontSizeMap: Record<AvatarSize, number> = {
  sm: 9,
  md: 11,
  lg: 14,
  xl: 16,
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function Avatar({ name = '', src, size = 'md', online, isMentor, className = '', style, ...props }: AvatarProps) {
  const px = sizeMap[size];
  const dotSize = 8;

  const container: React.CSSProperties = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: px,
    height: px,
    borderRadius: '50%',
    backgroundColor: src ? 'transparent' : 'var(--accent-dim)',
    overflow: 'hidden',
    flexShrink: 0,
    ...style,
  };

  const initialsStyle: React.CSSProperties = {
    color: 'var(--accent)',
    fontWeight: 600,
    fontSize: fontSizeMap[size],
    lineHeight: 1,
    userSelect: 'none',
  };

  const dotStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: dotSize,
    height: dotSize,
    borderRadius: '50%',
    backgroundColor: 'var(--success)',
    border: '2px solid var(--bg-base)',
  };

  const mentorBadgeStyle: React.CSSProperties = {
    position: 'absolute',
    top: -2,
    right: -2,
    width: dotSize + 4,
    height: dotSize + 4,
    borderRadius: '50%',
    backgroundColor: 'var(--accent)',
    color: 'var(--bg-base)',
    fontSize: dotSize - 1,
    fontWeight: 800,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--bg-base)',
    zIndex: 2,
  };

  return (
    <div className={className} style={container} {...props}>
      {src ? (
        <img
          src={src}
          alt={name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <span style={initialsStyle}>{getInitials(name)}</span>
      )}
      {isMentor && <span style={mentorBadgeStyle}>M</span>}
      {online && <span style={dotStyle} />}
    </div>
  );
}
