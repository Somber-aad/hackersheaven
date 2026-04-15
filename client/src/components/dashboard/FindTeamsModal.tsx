'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button, Input, Avatar, Badge } from '@/components/ui';
import { X, Search } from 'lucide-react';

type TeamResult = {
  _id: string;
  teamId: { _id: string; name: string; members: any[] };
  hackathonName: string;
  spotsLeft: number;
  leaderId?: { name: string };
};

interface Props {
  onClose: () => void;
}

export default function FindTeamsModal({ onClose }: Props) {
  const [query, setQuery] = useState('');
  const [teams, setTeams] = useState<TeamResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [requested, setRequested] = useState<Set<string>>(new Set());

  const search = async () => {
    setLoading(true);
    try {
      const res = await api.get('/explore/listings', { params: { hackathon: query, limit: 50 } });
      setTeams(res.data.listings || []);
    } catch {
      setTeams([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { search(); }, []);

  const handleRequest = async (listingId: string, teamId: string) => {
    try {
      await api.post(`/explore/listings/${listingId}/apply`, { message: '' });
      setRequested(prev => new Set(prev).add(listingId));
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to send request');
    }
  };

  return (
    <div style={overlay}>
      <div style={modal}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Find Teams</h2>
          <button onClick={onClose} style={closeBtn}><X size={18} /></button>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <Input
            placeholder="Search by team name..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && search()}
            icon={<Search size={14} />}
          />
          <Button variant="primary" onClick={search} disabled={loading}>Search</Button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 400, overflowY: 'auto' }}>
          {loading && <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>Searching...</p>}
          {!loading && teams.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>No teams found.</p>}
          {teams.map(listing => (
            <div key={listing._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', backgroundColor: 'var(--bg-elevated)', borderRadius: 10, gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar name={listing.teamId?.name || '?'} size="md" />
                <div>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>{listing.teamId?.name}</p>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {listing.hackathonName || 'No hackathon'} · {listing.teamId?.members?.length || 0} member{listing.teamId?.members?.length !== 1 ? 's' : ''} · {listing.spotsLeft} spot{listing.spotsLeft !== 1 ? 's' : ''} left
                  </p>
                </div>
              </div>
              {requested.has(listing._id) ? (
                <Badge variant="info">Request Sent</Badge>
              ) : (
                <Button variant="primary" size="sm" onClick={() => handleRequest(listing._id, listing.teamId?._id)}>
                  Request to Join
                </Button>
              )}
            </div>
          ))}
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
  borderRadius: 16, padding: 28, width: '100%', maxWidth: 520,
};
const closeBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: 'var(--text-muted)', display: 'flex', alignItems: 'center',
};
