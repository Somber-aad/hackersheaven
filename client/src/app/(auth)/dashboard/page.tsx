'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Users, ArrowRight } from 'lucide-react';
import { Card, Button, Input, Skeleton } from '@/components/ui';
import { useAuthStore } from '@/lib/stores/authStore';
import { teams } from '@/lib/api';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);

  const [teamName, setTeamName] = useState('');
  const [hackathonName, setHackathonName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState<'create' | 'join' | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  // If user already has a team, redirect (in effect to prevent render-phase side effects)
  useEffect(() => {
    if (!isLoading && user?.teamId) {
      setRedirecting(true);
      router.push('/home');
    }
  }, [isLoading, user, router]);

  // Show loading if auth is still loading or we're redirecting
  if (isLoading || redirecting) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-base)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
          <Skeleton width={200} height={20} />
          <Skeleton width={300} height={14} />
        </div>
      </div>
    );
  }

  const handleCreate = async () => {
    if (!teamName.trim()) return;
    setError('');
    setLoading('create');
    try {
      const res = await teams.create({ name: teamName.trim(), hackathonName: hackathonName.trim() || undefined });
      const teamId = res.data.team._id;
      router.push(`/workspace/${teamId}`);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message || (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to create team');
      setLoading(null);
    }
  };

  const handleJoin = async () => {
    const code = inviteCode.replace(/\s/g, '').toUpperCase();
    if (code.length < 4) return;
    setError('');
    setLoading('join');
    try {
      const res = await teams.join(code);
      const teamId = res.data.team._id;
      router.push(`/workspace/${teamId}`);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message || (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Invalid invite code');
      setLoading(null);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'var(--bg-base)', padding: 24,
    }}>
      <div style={{ width: '100%', maxWidth: 560 }}>
        {/* Greeting */}
        <div style={{ marginBottom: 32 }}>
          <h2 style={{
            fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em',
            color: 'var(--text-primary)', marginBottom: 4,
          }}>
            {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            You&apos;re not in a team yet. Create one or join with an invite code.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            padding: '10px 14px', borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)',
            color: 'var(--danger)', fontSize: 13, marginBottom: 16,
          }}>
            {error}
          </div>
        )}

        {/* Action Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Create Team Card */}
          <Card interactive style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--accent-dim)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Plus size={20} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 4 }}>
                Create a team
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Start fresh with your crew
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 'auto' }}>
              <Input
                placeholder="Team name"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
              />
              <Input
                placeholder="Hackathon (optional)"
                value={hackathonName}
                onChange={(e) => setHackathonName(e.target.value)}
              />
              <Button
                variant="primary"
                size="md"
                onClick={handleCreate}
                disabled={!teamName.trim() || loading === 'create'}
                style={{ width: '100%' }}
              >
                {loading === 'create' ? 'Creating...' : 'Create'} {loading !== 'create' && <ArrowRight size={14} />}
              </Button>
            </div>
          </Card>

          {/* Join Team Card */}
          <Card interactive style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--info-dim)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Users size={20} style={{ color: 'var(--info)' }} />
            </div>
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 4 }}>
                Join a team
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Enter your invite code
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 'auto' }}>
              <input
                placeholder="A3F9K2"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                maxLength={8}
                style={{
                  width: '100%', height: 44, padding: '0 14px',
                  backgroundColor: 'var(--accent-dim)',
                  border: '1px solid var(--accent-border)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 18, fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 600, letterSpacing: '0.15em',
                  color: 'var(--accent)', textAlign: 'center',
                  outline: 'none', transition: 'border-color 150ms ease',
                  textTransform: 'uppercase',
                }}
                onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--accent-border)'; }}
              />
              <Button
                variant="primary"
                size="md"
                onClick={handleJoin}
                disabled={inviteCode.replace(/\s/g, '').length < 4 || loading === 'join'}
                style={{ width: '100%' }}
              >
                {loading === 'join' ? 'Joining...' : 'Join team'} {loading !== 'join' && <ArrowRight size={14} />}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
