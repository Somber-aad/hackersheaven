'use client';

import { forwardRef, useState, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  error?: boolean | string;
  className?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ icon, error = false, className = '', style, onFocus, onBlur, ...props }, ref) => {
    const [focused, setFocused] = useState(false);

    const hasError = Boolean(error);
    const errorMessage = typeof error === 'string' ? error : null;

    const base: React.CSSProperties = {
      width: '100%',
      height: 38,
      padding: '0 14px',
      paddingLeft: icon ? 40 : 14,
      backgroundColor: 'var(--bg-base)',
      color: 'var(--text-primary)',
      border: `1px solid ${hasError ? 'var(--danger)' : focused ? 'var(--accent)' : 'var(--border-default)'}`,
      borderRadius: 'var(--radius-md)',
      fontSize: 14,
      fontFamily: 'inherit',
      outline: focused
        ? `2px solid ${hasError ? 'var(--danger-dim)' : 'var(--accent-dim)'}`
        : 'none',
      outlineOffset: 0,
      transition: 'border-color 150ms ease, outline 150ms ease',
      ...style,
    };

    return (
      <div style={{ width: '100%' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          {icon ? (
            <div
              aria-hidden
              style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
                color: hasError ? 'var(--danger)' : focused ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              {icon}
            </div>
          ) : null}

          <input
            ref={ref}
            className={className}
            style={base}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            {...props}
          />
        </div>

        {errorMessage ? (
          <div style={{ marginTop: 6, fontSize: 12, color: 'var(--danger)' }}>{errorMessage}</div>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
