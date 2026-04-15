'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

export type CardVariant = 'default' | 'hover' | 'selected';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  children?: ReactNode;
  className?: string;
  interactive?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ variant = 'default', interactive = false, className = '', style, children, ...props }, ref) => {
    const variantMap: Record<CardVariant, React.CSSProperties> = {
      default: {
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
      },
      hover: {
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
      },
      selected: {
        backgroundColor: 'var(--accent-dim)',
        border: '1px solid var(--accent)',
      },
    };

    const base: React.CSSProperties = {
      borderRadius: 'var(--radius-lg)',
      padding: 20,
      transition: 'border-color 150ms ease, background-color 150ms ease',
      cursor: interactive ? 'pointer' : undefined,
      ...variantMap[variant],
      ...style,
    };

    return (
      <div
        ref={ref}
        className={className}
        style={base}
        onMouseEnter={(e) => {
          if (interactive && variant === 'default') {
            const el = e.currentTarget;
            el.style.backgroundColor = 'var(--bg-elevated)';
            el.style.borderColor = 'var(--border-default)';
          }
          props.onMouseEnter?.(e);
        }}
        onMouseLeave={(e) => {
          if (interactive && variant === 'default') {
            const el = e.currentTarget;
            el.style.backgroundColor = 'var(--bg-surface)';
            el.style.borderColor = 'var(--border-subtle)';
          }
          props.onMouseLeave?.(e);
        }}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
