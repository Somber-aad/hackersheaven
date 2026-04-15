'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { useAuthStore } from '@/lib/stores/authStore';

export default function AppNavbar() {
  const { isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const [workspaceHref, setWorkspaceHref] = useState<string | null>(null);

  // Read lastWorkspaceId from localStorage (client-only)
  useEffect(() => {
    const lastId = localStorage.getItem('lastWorkspaceId');
    setWorkspaceHref(lastId ? `/workspace/${lastId}` : null);
  }, [isAuthenticated]);

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
      height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 32px',
      backgroundColor: 'var(--bg-base)',
      borderBottom: '1px solid var(--border-subtle)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
        <Link href="/" style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', textDecoration: 'none', letterSpacing: '-0.02em' }}>
          HackersHeaven
        </Link>
        <div style={{ display: 'flex', gap: 24 }}>
          <Link href="/explore" style={{ fontSize: 14, color: 'var(--text-secondary)', textDecoration: 'none', transition: 'color 150ms' }}>
            Explore Teams
          </Link>
          <Link href="/mentors" style={{ fontSize: 14, color: 'var(--text-secondary)', textDecoration: 'none', transition: 'color 150ms' }}>
            Mentors
          </Link>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {isAuthenticated ? (
          <>
            {workspaceHref ? (
              <Link href={workspaceHref} style={{ textDecoration: 'none' }}>
                <Button variant="secondary" size="sm">Go to Workspace</Button>
              </Link>
            ) : (
              <Link href="/home" style={{ textDecoration: 'none' }}>
                <Button variant="secondary" size="sm">Dashboard</Button>
              </Link>
            )}
            <Button variant="ghost" size="sm" onClick={() => logout()}>Log out</Button>
          </>
        ) : (
          <>
            <Link href="/login" style={{ textDecoration: 'none' }}>
              <Button variant="secondary" size="sm">Log in</Button>
            </Link>
            <Link href="/login" style={{ textDecoration: 'none' }}>
              <Button variant="primary" size="sm">Get started</Button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
