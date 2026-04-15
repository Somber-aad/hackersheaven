'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/authStore';
import { Button, Input } from '@/components/ui';
import { X } from 'lucide-react';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function JoinTeamModal({ onClose, onSuccess }: Props) {
  const router = useRouter();
  const { user, token, setUser } = useAuthStore();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    const inviteCode = code.replace(/\s/g, '').toUpperCase();
    if (inviteCode.length < 4) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/teams/join', { inviteCode });
      const teamId = res.data.team._id;
      if (user && token) setUser({ ...user, teamId }, token);
      onSuccess();
      router.push(`/workspace/${teamId}`);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Invalid or expired code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={overlay}>
      <div style={modal}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Join a Team</h2>
          <button onClick={onClose} style={closeBtn}><X size={18} /></button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={label}>Invite Code</label>
            <input
              placeholder="A3F9K2"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              maxLength={8}
              style={codeInput}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            />
          </div>
          {error && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={handleSubmit} disabled={code.replace(/\s/g, '').length < 4 || loading}>
              {loading ? 'Joining...' : 'Join Team'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
};
const modal: React.CSSProperties = {
  backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
  borderRadius: 16, padding: 28, width: '100%', maxWidth: 400,
};
const closeBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: 'var(--text-muted)', display: 'flex', alignItems: 'center',
};
const label: React.CSSProperties = {
  fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block',
};
const codeInput: React.CSSProperties = {
  width: '100%', height: 52, padding: '0 16px', borderRadius: 8,
  backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)',
  fontSize: 22, fontFamily: 'monospace', fontWeight: 700,
  letterSpacing: '0.2em', color: 'var(--accent)', textAlign: 'center',
  outline: 'none', textTransform: 'uppercase',
};
