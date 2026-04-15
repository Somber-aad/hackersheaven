'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Shield, MessageSquare, Brain, ArrowRight } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import MeshCanvas from '@/components/ui/MeshCanvas';
import { api, auth } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/authStore';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Enter your name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
});

type LoginData = z.infer<typeof loginSchema>;
type RegisterData = z.infer<typeof registerSchema>;

const pills = [
  { icon: MessageSquare, text: 'Real-time channels' },
  { icon: Brain, text: 'AI-powered mentor' },
  { icon: Shield, text: 'Secure team vaults' },
];

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setUser = useAuthStore((s) => s.setUser);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const joinListingId = searchParams?.get('joinListingId') || '';

  useEffect(() => {
    const desiredMode = searchParams?.get('mode');
    if (desiredMode === 'register') {
      setMode('register');
    }
  }, [searchParams]);

  const postAuthNavigate = async (token: string) => {
    if (!joinListingId) {
      router.push('/home');
      return;
    }

    try {
      const res = await api.post(`/explore/listings/${joinListingId}/join`);
      const nextUser = res.data?.user;
      const teamId = res.data?.team?._id || nextUser?.teamId;

      if (nextUser) {
        setUser(nextUser, token);
      }

      if (teamId) {
        router.push(`/workspace/${teamId}`);
      } else {
        router.push('/dashboard');
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message
        || (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.error
        || 'Could not join that team (it may be full or closed).';
      setError(msg);
      alert(msg);
      router.push('/explore');
    }
  };

  const loginForm = useForm<LoginData>();
  const registerForm = useForm<RegisterData>();

  const handleLogin = async (data: LoginData) => {
    setError('');
    setLoading(true);
    try {
      const res = await auth.login(data);
      setUser(res.data.user, res.data.token);
      await postAuthNavigate(res.data.token);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message
        || (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.error
        || 'Login failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (data: RegisterData) => {
    setError('');
    setLoading(true);
    try {
      const res = await auth.register(data);
      setUser(res.data.user, res.data.token);
      await postAuthNavigate(res.data.token);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.message
        || (err as { response?: { data?: { message?: string; error?: string } } })?.response?.data?.error
        || 'Registration failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const pillToggleBase: React.CSSProperties = {
    padding: '8px 20px', fontSize: 13, fontWeight: 600, border: 'none',
    cursor: 'pointer', borderRadius: 'var(--radius-full)', transition: 'all 150ms ease',
    fontFamily: 'inherit',
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* ═══ Left Panel (55%) ═══ */}
      <div style={{
        width: '55%', backgroundColor: 'var(--bg-surface)', position: 'relative',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
      }}>
        <MeshCanvas />
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 400 }}>
          <h2 style={{
            fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em',
            color: 'var(--text-primary)', marginBottom: 8, lineHeight: 1.4,
          }}>
            &ldquo;Ship your hackathon project<br />without the chaos&rdquo;
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 32 }}>
            Everything your team needs in one workspace.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {pills.map((p) => (
              <div key={p.text} style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-full)', padding: '8px 16px',
                fontSize: 13, color: 'var(--text-secondary)',
              }}>
                <p.icon size={14} style={{ color: 'var(--accent)' }} />
                {p.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══ Right Panel (45%) ═══ */}
      <div style={{
        width: '45%', backgroundColor: 'var(--bg-base)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{
          width: 380, backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-xl)', padding: 32,
        }}>
          <div style={{ marginBottom: 12 }}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => router.push('/')}
              style={{ paddingLeft: 0 }}
            >
              Back to Home
            </Button>
          </div>

          {/* Logo */}
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 24, textAlign: 'center' }}>
            HackersHeaven
          </div>

          {/* Pill Toggle */}
          <div style={{
            display: 'flex', backgroundColor: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-full)', padding: 3, marginBottom: 24,
          }}>
            <button
              onClick={() => { setMode('login'); setError(''); }}
              style={{
                ...pillToggleBase, flex: 1,
                backgroundColor: mode === 'login' ? 'var(--accent)' : 'transparent',
                color: mode === 'login' ? 'var(--text-on-accent)' : 'var(--text-secondary)',
              }}
            >
              Log in
            </button>
            <button
              onClick={() => { setMode('register'); setError(''); }}
              style={{
                ...pillToggleBase, flex: 1,
                backgroundColor: mode === 'register' ? 'var(--accent)' : 'transparent',
                color: mode === 'register' ? 'var(--text-on-accent)' : 'var(--text-secondary)',
              }}
            >
              Register
            </button>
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

          {/* ═══ Login Form ═══ */}
          {mode === 'login' && (
            <form onSubmit={loginForm.handleSubmit(handleLogin)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>Email</label>
                <Input
                  type="email"
                  placeholder="you@example.com"
                  error={!!loginForm.formState.errors.email}
                  {...loginForm.register('email', { required: true, pattern: /\S+@\S+\.\S+/ })}
                />
                {loginForm.formState.errors.email && (
                  <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4, display: 'block' }}>Enter a valid email</span>
                )}
              </div>
              <div>
                <label style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>Password</label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  error={!!loginForm.formState.errors.password}
                  {...loginForm.register('password', { required: true, minLength: 8 })}
                />
                {loginForm.formState.errors.password && (
                  <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4, display: 'block' }}>At least 8 characters</span>
                )}
              </div>
              <Button variant="primary" size="lg" type="submit" disabled={loading}
                style={{ width: '100%', marginTop: 8, height: 44 }}>
                {loading ? 'Signing in...' : 'Sign in'} {!loading && <ArrowRight size={16} />}
              </Button>
            </form>
          )}

          {/* ═══ Register Form ═══ */}
          {mode === 'register' && (
            <form onSubmit={registerForm.handleSubmit(handleRegister)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>Name</label>
                <Input
                  placeholder="Aryan Sharma"
                  error={!!registerForm.formState.errors.name}
                  {...registerForm.register('name', { required: true, minLength: 2 })}
                />
                {registerForm.formState.errors.name && (
                  <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4, display: 'block' }}>Enter your name</span>
                )}
              </div>
              <div>
                <label style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>Email</label>
                <Input
                  type="email"
                  placeholder="you@example.com"
                  error={!!registerForm.formState.errors.email}
                  {...registerForm.register('email', { required: true, pattern: /\S+@\S+\.\S+/ })}
                />
                {registerForm.formState.errors.email && (
                  <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4, display: 'block' }}>Enter a valid email</span>
                )}
              </div>
              <div>
                <label style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block' }}>Password</label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  error={!!registerForm.formState.errors.password}
                  {...registerForm.register('password', { required: true, minLength: 8 })}
                />
                {registerForm.formState.errors.password && (
                  <span style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4, display: 'block' }}>At least 8 characters</span>
                )}
              </div>
              <Button variant="primary" size="lg" type="submit" disabled={loading}
                style={{ width: '100%', marginTop: 8, height: 44 }}>
                {loading ? 'Creating account...' : 'Create account'} {!loading && <ArrowRight size={16} />}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
