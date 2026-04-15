'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useMentorAuthStore } from '@/lib/stores/mentorAuthStore';
import { mentorAuth, mentorEngagements } from '@/lib/mentorApi';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  Inbox, 
  Wallet, 
  UserCircle, 
  ArrowLeft, 
  LogOut,
  Bell,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { Avatar, Badge, Button } from '@/components/ui';

interface MentorLayoutProps {
  children: React.ReactNode;
}

export default function MentorLayout({ children }: MentorLayoutProps) {
  const { mentor, mentorToken, setMentor, mentorLogout, isAuthenticated } = useMentorAuthStore();
  const [isLoaded, setIsLoaded] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const router = useRouter();
  const pathname = usePathname();

  const REQUESTS_LAST_VIEWED_KEY = 'hh_mentor_requests_last_viewed_at';

  useEffect(() => {
    if (pathname === '/mentor/login') {
      setIsLoaded(true);
      return;
    }

    const initAuth = async () => {
      const token = localStorage.getItem('hh_mentor_token');
      if (!token) {
        router.push('/mentor/login');
        setIsLoaded(true); // Allow showing the login page
        return;
      }

      try {
        const res = await mentorAuth.me();
        setMentor(res.data, token);
        setIsLoaded(true);
      } catch (err) {
        mentorLogout();
        router.push('/mentor/login');
        setIsLoaded(true);
      }
    };

    if (!isAuthenticated) {
      initAuth();
    } else {
      setIsLoaded(true);
    }
  }, [isAuthenticated, mentorLogout, router, setMentor, pathname]);

  useEffect(() => {
    if (!isLoaded) return;
    if (pathname === '/mentor/login') return;

    // Mark requests as "seen" when the mentor opens the requests list or a request detail.
    if (pathname.startsWith('/mentor/requests')) {
      try {
        localStorage.setItem(REQUESTS_LAST_VIEWED_KEY, String(Date.now()));
      } catch {
        // ignore
      }
    }

    const token = localStorage.getItem('hh_mentor_token');
    if (!token) return;

    let cancelled = false;

    const refreshPendingCount = async () => {
      try {
        const res = await mentorEngagements.getAll();
        if (cancelled) return;
        let lastViewedAt = 0;
        try {
          const raw = localStorage.getItem(REQUESTS_LAST_VIEWED_KEY);
          lastViewedAt = raw ? Number(raw) : 0;
        } catch {
          lastViewedAt = 0;
        }

        const engagements = Array.isArray(res.data?.engagements) ? res.data.engagements : [];
        const pending = engagements.filter((e: any) => {
          if (e?.status !== 'pending') return false;
          const createdAt = e?.createdAt ? new Date(e.createdAt).getTime() : 0;
          return createdAt > lastViewedAt;
        }).length;
        setPendingRequestsCount(pending);
      } catch {
        // Ignore — badge will keep last known value
      }
    };

    refreshPendingCount();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, pathname]);

  if (!isLoaded) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-base)' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading Mentor Hub...</p>
      </div>
    );
  }

  // If we're on the login page, don't wrap with the sidebar layout
  if (pathname === '/mentor/login') {
    return <>{children}</>;
  }

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/mentor/dashboard' },
    { label: 'Requests', icon: Inbox, href: '/mentor/requests', badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined },
    { label: 'Earnings', icon: Wallet, href: '/mentor/earnings' },
    { label: 'My Profile', icon: UserCircle, href: '/mentor/profile' },
  ];

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
      {/* Sidebar */}
      <aside style={{ 
        width: 240, 
        backgroundColor: 'var(--bg-surface)', 
        borderRight: '1px solid var(--border-subtle)', 
        display: 'flex', 
        flexDirection: 'column',
        zIndex: 50
      }}>
        <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
            <span style={{ fontSize: 18, fontWeight: 800 }}>HackersHeaven</span>
            <Badge variant="gold" style={{ fontSize: 10, padding: '1px 6px' }}>MENTOR</Badge>
          </div>

          <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 12, backgroundColor: 'var(--bg-elevated)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar name={mentor?.name || 'M'} src={mentor?.avatar} size="md" isMentor />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {mentor?.name}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: mentor?.isAvailable ? '#22c55e' : '#94a3b8' }} />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {mentor?.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 12, 
                  padding: '10px 12px', 
                  borderRadius: 8,
                  textDecoration: 'none',
                  color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                  backgroundColor: isActive ? 'rgba(226, 201, 126, 0.08)' : 'transparent',
                  transition: '150ms ease'
                }}
              >
                <item.icon size={18} />
                <span style={{ fontSize: 14, fontWeight: 500 }}>{item.label}</span>
                {item.badge ? (
                  <span style={{ marginLeft: 'auto', backgroundColor: 'var(--accent)', color: 'var(--bg-base)', fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 10 }}>
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Link 
            href="/"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 12, 
              padding: '10px 12px', 
              borderRadius: 8,
              textDecoration: 'none',
              color: 'var(--text-muted)',
              fontSize: 14,
              transition: '150ms ease'
            }}
          >
            <ArrowLeft size={18} />
            <span>Back to main site</span>
          </Link>
          <button 
            onClick={() => { mentorLogout(); router.push('/mentor/login'); }}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 12, 
              padding: '10px 12px', 
              borderRadius: 8,
              border: 'none',
              backgroundColor: 'transparent',
              color: 'var(--text-muted)',
              fontSize: 14,
              cursor: 'pointer',
              textAlign: 'left',
              transition: '150ms ease'
            }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, overflowY: 'auto', padding: 40 }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
