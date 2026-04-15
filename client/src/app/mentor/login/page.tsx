'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMentorAuthStore } from '@/lib/stores/mentorAuthStore';
import { mentorAuth } from '@/lib/mentorApi';
import { Button, Input, Card, Badge } from '@/components/ui';
import { Mail, Lock, User, Phone, CheckCircle2, ChevronRight, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import MeshCanvas from '@/components/ui/MeshCanvas';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const registerSchema = loginSchema.extend({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  confirmPassword: z.string(),
  agree: z.boolean().refine(v => v === true, 'You must agree to guidelines'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export default function MentorLoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const setMentor = useMentorAuthStore((state) => state.setMentor);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<any>({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema) as any,
    defaultValues: {
      agree: false,
    },
  });

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    setError(null);
    try {
      let res;
      if (isRegister) {
        res = await mentorAuth.register({
          name: data.name,
          email: data.email,
          password: data.password,
        });
      } else {
        res = await mentorAuth.login({
          email: data.email,
          password: data.password,
        });
      }

      const { mentor, token } = res.data;
      localStorage.setItem('hh_mentor_token', token);
      setMentor(mentor, token);
      router.push('/mentor/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'An error occurred during authentication');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-base)' }}>
      {/* Left Panel */}
      <div style={{ 
        flex: '0 0 55%', 
        position: 'relative', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        overflow: 'hidden',
        borderRight: '1px solid var(--border-subtle)'
      }}>
        <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
          <MeshCanvas />
        </div>
        <div style={{ position: 'relative', zIndex: 10, textAlign: 'center', padding: 40 }}>
          <h1 style={{ fontSize: 56, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 16, letterSpacing: '-0.03em' }}>
            Mentor hub
          </h1>
          <p style={{ fontSize: 20, color: 'var(--text-secondary)', marginBottom: 40, maxWidth: 460 }}>
            Guide teams. Share experience. Get paid. Join the elite network of hackathon winners.
          </p>
          
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <Badge variant="gold" style={{ padding: '8px 16px', fontSize: 14 }}>Set your rate</Badge>
            <Badge variant="gold" style={{ padding: '8px 16px', fontSize: 14 }}>Choose your teams</Badge>
            <Badge variant="gold" style={{ padding: '8px 16px', fontSize: 14 }}>Get paid instantly</Badge>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div style={{ flex: '1', display: 'flex', alignItems: 'center', justifyItems: 'center', padding: '0 64px' }}>
        <div style={{ width: '100%', maxWidth: 440, margin: '0 auto' }}>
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

          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <Link href="/" style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', textDecoration: 'none', display: 'block', marginBottom: 24 }}>
              HackersHeaven
            </Link>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
              {isRegister ? 'Create mentor account' : 'Mentor login'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Manage your availability and track your earnings
            </p>
          </div>

          <Card style={{ padding: 32 }}>
             {/* Toggle Pill */}
            <div style={{ 
              display: 'flex', 
              backgroundColor: 'var(--bg-surface)', 
              borderRadius: 8, 
              padding: 4, 
              marginBottom: 24 
            }}>
              <button 
                onClick={() => { setIsRegister(false); setError(null); reset(); }}
                style={{ 
                  flex: 1, 
                  padding: '8px 0', 
                  borderRadius: 6, 
                  fontSize: 14, 
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: !isRegister ? 'var(--bg-elevated)' : 'transparent',
                  color: !isRegister ? 'var(--text-primary)' : 'var(--text-secondary)',
                  transition: '150ms ease'
                }}
              >
                Sign in
              </button>
              <button 
                onClick={() => { setIsRegister(true); setError(null); reset(); }}
                style={{ 
                  flex: 1, 
                  padding: '8px 0', 
                  borderRadius: 6, 
                  fontSize: 14, 
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: isRegister ? 'var(--bg-elevated)' : 'transparent',
                  color: isRegister ? 'var(--text-primary)' : 'var(--text-secondary)',
                  transition: '150ms ease'
                }}
              >
                Register
              </button>
            </div>

            {error && (
              <div style={{ 
                backgroundColor: 'rgba(239, 68, 68, 0.1)', 
                border: '1px solid #ef4444', 
                color: '#ef4444', 
                padding: '12px 16px', 
                borderRadius: 8, 
                fontSize: 13, 
                marginBottom: 20 
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {isRegister && (
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Full Name</label>
                  <Input 
                    {...register('name')}
                    placeholder="Enter your full name" 
                    icon={<User size={16} />}
                    error={errors.name?.message as string}
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Email Address</label>
                <Input 
                  {...register('email')}
                  type="email"
                  placeholder="mentor@hackersheaven.com" 
                  icon={<Mail size={16} />}
                  error={errors.email?.message as string}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Password</label>
                <div style={{ position: 'relative' }}>
                  <Input 
                    {...register('password')}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 8 characters" 
                    icon={<Lock size={16} />}
                    error={errors.password?.message as string}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: 12, top: 12, border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {isRegister && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Confirm Password</label>
                    <Input 
                      {...register('confirmPassword')}
                      type="password"
                      placeholder="Repeat password" 
                      icon={<Lock size={16} />}
                      error={errors.confirmPassword?.message as string}
                    />
                  </div>
                  <label style={{ display: 'flex', gap: 10, cursor: 'pointer', marginTop: 8 }}>
                    <input type="checkbox" {...register('agree')} style={{ accentColor: 'var(--accent)', marginTop: 2 }} />
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      I agree to the mentor guidelines and platform terms
                    </span>
                  </label>
                  {errors.agree && <p style={{ fontSize: 12, color: 'var(--error)', marginTop: -8 }}>{errors.agree.message as string}</p>}
                </>
              )}

              <Button 
                type="submit" 
                variant="primary" 
                style={{ width: '100%', height: 48, marginTop: 12 }}
                disabled={isLoading}
              >
                {isLoading ? 'Processing...' : (isRegister ? 'Create Account' : 'Sign in')}
              </Button>
            </form>
          </Card>

          <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14, color: 'var(--text-muted)' }}>
            {isRegister ? (
              <>Already registered? <span style={{ color: 'var(--accent)', cursor: 'pointer' }} onClick={() => setIsRegister(false)}>Sign in</span></>
            ) : (
              <>Not a mentor yet? <span style={{ color: 'var(--accent)', cursor: 'pointer' }} onClick={() => setIsRegister(true)}>Register here</span></>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
