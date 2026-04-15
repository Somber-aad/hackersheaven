'use client';

import { type HTMLAttributes } from 'react';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  width?: number | string;
  height?: number | string;
  circle?: boolean;
  className?: string;
}

export function Skeleton({
  width,
  height = 16,
  circle = false,
  className = '',
  style,
  ...props
}: SkeletonProps) {
  const base: React.CSSProperties = {
    backgroundColor: 'var(--bg-elevated)',
    borderRadius: circle ? '50%' : 'var(--radius-md)',
    width: circle ? height : width,
    height,
    flexShrink: 0,
    ...style,
  };

  return <div className={className} style={base} {...props} />;
}
