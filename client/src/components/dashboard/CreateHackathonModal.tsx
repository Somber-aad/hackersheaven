'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Button, Input } from '@/components/ui';
import { X } from 'lucide-react';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateHackathonModal({ onClose, onSuccess }: Props) {
  const [form, setForm] = useState({ title: '', description: '', startDate: '', endDate: '', deadline: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.title || !form.startDate || !form.endDate) { setError('Title, start date and end date are required'); return; }
    if (form.deadline && new Date(form.deadline) <= new Date()) { setError('Deadline must be in the future'); return; }
    setError('');
    setLoading(true);
    try {
      await api.post('/hackathons', {
        title: form.title,
        description: form.description,
        startDate: form.startDate,
        endDate: form.endDate,
        deadline: form.deadline || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to create hackathon');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={overlay}>
      <div style={modal}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Create Hackathon</h2>
          <button onClick={onClose} style={closeBtn}><X size={18} /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={label}>Title</label>
            <Input placeholder="HackFest 2025" value={form.title} onChange={set('title')} />
          </div>
          <div>
            <label style={label}>Description</label>
            <textarea value={form.description} onChange={set('description')} placeholder="What's this hackathon about?" rows={3}
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)', fontSize: 14, outline: 'none', resize: 'vertical', fontFamily: 'inherit' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={label}>Start Date</label>
              <input type="datetime-local" value={form.startDate} onChange={set('startDate')} style={dtInput} />
            </div>
            <div>
              <label style={label}>End Date</label>
              <input type="datetime-local" value={form.endDate} onChange={set('endDate')} style={dtInput} />
            </div>
          </div>
          <div>
            <label style={label}>Submission Deadline <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
            <input type="datetime-local" value={form.deadline} onChange={set('deadline')} style={dtInput} />
          </div>
          {error && <p style={{ color: '#ef4444', fontSize: 13 }}>{error}</p>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={handleSubmit} disabled={loading}>{loading ? 'Creating...' : 'Create Hackathon'}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

const overlay: React.CSSProperties = { position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modal: React.CSSProperties = { backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 16, padding: 28, width: '100%', maxWidth: 480 };
const closeBtn: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' };
const label: React.CSSProperties = { fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block', fontWeight: 500 };
const dtInput: React.CSSProperties = { width: '100%', height: 44, padding: '0 12px', borderRadius: 8, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)', fontSize: 14, outline: 'none' };
