'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconOnly?: boolean;
  children?: ReactNode;
  className?: string;
}

const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    border: 'none',
  },
  secondary: {
    backgroundColor: 'transparent',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-default)',
  },
  ghost: {
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    border: 'none',
  },
  danger: {
    backgroundColor: 'var(--danger-dim)',
    color: 'var(--danger)',
    border: '1px solid var(--danger-border)',
  },
};

const sizeStyles: Record<ButtonSize, React.CSSProperties> = {
  sm: { height: 32, padding: '0 12px', fontSize: 13 },
  md: { height: 38, padding: '0 20px', fontSize: 14 },
  lg: { height: 44, padding: '0 24px', fontSize: 14 },
};

const iconOnlySizes: Record<ButtonSize, React.CSSProperties> = {
  sm: { width: 32, height: 32, padding: 0 },
  md: { width: 38, height: 38, padding: 0 },
  lg: { width: 44, height: 44, padding: 0 },
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', icon, iconOnly = false, className = '', style, children, ...props }, ref) => {
    const base: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 'var(--radius-md)',
      fontWeight: 600,
      fontFamily: 'inherit',
      cursor: 'pointer',
      transition: 'all 150ms ease',
      lineHeight: 1,
      whiteSpace: 'nowrap',
      ...variantStyles[variant],
      ...(iconOnly ? iconOnlySizes[size] : sizeStyles[size]),
      ...style,
    };

    return (
      <button
        ref={ref}
        className={className}
        style={base}
        onMouseDown={(e) => {
          (e.currentTarget as HTMLElement).style.transform = 'scale(0.97)';
          props.onMouseDown?.(e);
        }}
        onMouseUp={(e) => {
          (e.currentTarget as HTMLElement).style.transform = 'scale(1)';
          props.onMouseUp?.(e);
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.transform = 'scale(1)';
          props.onMouseLeave?.(e);
        }}
        onMouseEnter={(e) => {
          const el = e.currentTarget as HTMLElement;
          if (variant === 'primary') {
            el.style.backgroundColor = 'var(--accent-hover)';
          } else if (variant === 'secondary') {
            el.style.backgroundColor = 'var(--bg-elevated)';
            el.style.borderColor = 'var(--border-strong)';
          } else if (variant === 'ghost') {
            el.style.backgroundColor = 'var(--bg-elevated)';
            el.style.color = 'var(--text-primary)';
          } else if (variant === 'danger') {
            el.style.backgroundColor = '#F8717125';
          }
          props.onMouseEnter?.(e);
        }}
        onMouseOut={(e) => {
          const el = e.currentTarget as HTMLElement;
          el.style.backgroundColor = variantStyles[variant].backgroundColor as string;
          el.style.color = variantStyles[variant].color as string;
          if (variant === 'secondary') {
            el.style.borderColor = '';
          }
        }}
        {...props}
      >
        {icon ? <span style={{ display: 'inline-flex', alignItems: 'center' }}>{icon}</span> : null}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
