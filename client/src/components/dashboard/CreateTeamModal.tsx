'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Button, Input } from '@/components/ui';
import { X, Copy, Check } from 'lucide-react';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
  preselectedHackathonId?: string;
}

export default function CreateTeamModal({ onClose, onSuccess, preselectedHackathonId }: Props) {
  const [teamName, setTeamName] = useState('');
  const [hackathonName, setHackathonName] = useState('');
  const [deadline, setDeadline] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [copied, setCopied] = useState(false);

  const handleSubmit = async () => {
    if (!teamName.trim()) return;
    if (deadline && new Date(deadline) <= new Date()) {
      setError('Deadline must be in the future');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/teams', {
        name: teamName.trim(),
        hackathonName: hackathonName.trim() || undefined,
        hackathonId: preselectedHackathonId || undefined,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
      });
      setInviteCode(res.data.team.inviteCode);
      onSuccess();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to create team');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={overlay}>
      <div style={modal}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Create New Team</h2>
          <button onClick={onClose} style={closeBtn}><X size={18} /></button>
        </div>

        {inviteCode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'center' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Team created! Share this invite code with your teammates.</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '16px 20px', backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)', borderRadius: 12 }}>
              <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: '0.2em', color: 'var(--accent)', fontFamily: 'monospace' }}>{inviteCode}</span>
              <button onClick={handleCopy} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)' }}>
                {copied ? <Check size={18} /> : <Copy size={18} />}
              </button>
            </div>
            <Button variant="primary" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={label}>Team Name</label>
              <Input placeholder="e.g. Team Rocket" value={teamName} onChange={e => setTeamName(e.target.value)} />
            </div>
            <div>
              <label style={label}>Hackathon Name <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
              <Input placeholder="e.g. HackFest 2025" value={hackathonName} onChange={e => setHackathonName(e.target.value)} />
            </div>
            <div>
              <label style={label}>Submission Deadline <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                style={dtInput}
              />
            </div>
            {error && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button variant="primary" onClick={handleSubmit} disabled={!teamName.trim() || loading}>
                {loading ? 'Creating...' : 'Create Team'}
              </Button>
            </div>
          </div>
        )}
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
  borderRadius: 16, padding: 28, width: '100%', maxWidth: 440,
};
const closeBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: 'var(--text-muted)', display: 'flex', alignItems: 'center',
};
const label: React.CSSProperties = {
  fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block',
};
const dtInput: React.CSSProperties = {
  width: '100%', height: 44, padding: '0 12px', borderRadius: 8,
  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
  color: 'var(--text-primary)', fontSize: 14, outline: 'none',
};
