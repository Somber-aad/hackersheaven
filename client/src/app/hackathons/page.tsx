'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, Badge, Button } from '@/components/ui';
import { Calendar, Users, ArrowRight } from 'lucide-react';
import DeadlineCountdown from '@/components/DeadlineCountdown';
import CreateHackathonModal from '@/components/dashboard/CreateHackathonModal';

type Hackathon = {
  _id: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  deadline?: string;
  status: 'upcoming' | 'ongoing' | 'ended';
  teams: string[];
};

const statusVariant: Record<string, 'success' | 'gold' | 'default'> = {
  ongoing: 'success',
  upcoming: 'gold',
  ended: 'default',
};

export default function HackathonsPage() {
  const router = useRouter();
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [filter, setFilter] = useState<'all' | 'ongoing' | 'upcoming' | 'ended'>('all');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const fetchHackathons = () => {
    api.get('/hackathons').then(r => setHackathons(r.data.hackathons)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchHackathons(); }, []);

  const filtered = filter === 'all' ? hackathons : hackathons.filter(h => h.status === filter);

  const tabs = ['all', 'ongoing', 'upcoming', 'ended'] as const;

  if (loading) return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Loading...</div>;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-base)', padding: '40px 24px' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Hackathons</h1>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <p style={{ color: 'var(--text-secondary)' }}>Browse and join active hackathons.</p>
          <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>+ Create Hackathon</Button>
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 32 }}>
          {tabs.map(t => (
            <button key={t} onClick={() => setFilter(t)} style={{
              padding: '8px 16px', borderRadius: 20, fontSize: 13, fontWeight: 500,
              border: 'none', cursor: 'pointer',
              backgroundColor: filter === t ? 'var(--accent)' : 'var(--bg-elevated)',
              color: filter === t ? 'var(--bg-base)' : 'var(--text-secondary)',
            }}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>No hackathons found.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
            {filtered.map(h => (
              <Card key={h._id} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>{h.title}</h3>
                  <Badge variant={statusVariant[h.status]}>{h.status}</Badge>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1 }}>
                  {h.description || 'No description provided.'}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={12} /> {new Date(h.startDate).toLocaleDateString()} → {new Date(h.endDate).toLocaleDateString()}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Users size={12} /> {h.teams?.length || 0} teams
                  </span>
                </div>
                {h.deadline && <DeadlineCountdown deadline={h.deadline} />}
                <Button variant="primary" size="sm" onClick={() => router.push(`/hackathons/${h._id}`)}>
                  View <ArrowRight size={13} />
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
      {showCreate && <CreateHackathonModal onClose={() => setShowCreate(false)} onSuccess={() => { setLoading(true); fetchHackathons(); }} />}
    </div>
  );
}
