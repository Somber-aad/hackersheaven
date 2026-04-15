'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui';
import { X } from 'lucide-react';

interface Props {
  hackathonId: string;
  currentDeadline?: string;
  onClose: () => void;
  onSaved: (newDeadline: string) => void;
}

export default function EditDeadlineModal({ hackathonId, currentDeadline, onClose, onSaved }: Props) {
  const toLocalInput = (d?: string) => {
    if (!d) return '';
    const dt = new Date(d);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  };

  const [value, setValue] = useState(toLocalInput(currentDeadline));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!value) return;
    if (new Date(value) <= new Date()) { setError('Deadline must be in the future'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await api.patch(`/hackathons/${hackathonId}/deadline`, { deadline: new Date(value).toISOString() });
      onSaved(res.data.hackathon.deadline);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to update deadline');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={overlay}>
      <div style={modal}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>Edit Deadline</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={16} /></button>
        </div>
        <input
          type="datetime-local"
          value={value}
          onChange={e => setValue(e.target.value)}
          style={{ width: '100%', height: 44, padding: '0 12px', borderRadius: 8, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)', fontSize: 14, outline: 'none', marginBottom: 12 }}
        />
        {error && <p style={{ color: '#ef4444', fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} disabled={!value || loading}>{loading ? 'Saving...' : 'Save'}</Button>
        </div>
      </div>
    </div>
  );
}

const overlay: React.CSSProperties = { position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modal: React.CSSProperties = { backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 14, padding: 24, width: '100%', maxWidth: 380 };
