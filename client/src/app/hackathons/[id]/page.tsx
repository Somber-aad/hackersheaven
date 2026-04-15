'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/authStore';
import { Card, Badge, Button, Input, Avatar } from '@/components/ui';
import { Calendar, Users, ArrowLeft, Pencil } from 'lucide-react';
import DeadlineCountdown from '@/components/DeadlineCountdown';
import EditDeadlineModal from '@/components/EditDeadlineModal';

type Team = { _id: string; name: string; members: { _id: string; name: string; avatar?: string }[]; inviteCode: string };
type Hackathon = { _id: string; title: string; description: string; startDate: string; endDate: string; deadline?: string; status: string; teams: Team[]; createdBy?: string };

const statusVariant: Record<string, 'success' | 'gold' | 'default'> = { ongoing: 'success', upcoming: 'gold', ended: 'default' };

export default function HackathonLobby() {
  const { id } = useParams();
  const router = useRouter();
  const { user, token, setUser } = useAuthStore();
  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [loading, setLoading] = useState(true);
  const [teamName, setTeamName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [mode, setMode] = useState<'create' | 'join' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showEditDeadline, setShowEditDeadline] = useState(false);

  const isCreator = hackathon?.createdBy && user && (hackathon.createdBy === (user.id || user._id));

  useEffect(() => {
    api.get(`/hackathons/${id}`).then(r => setHackathon(r.data.hackathon)).finally(() => setLoading(false));
  }, [id]);

  const handleAction = async () => {
    if (!mode) return;
    setError('');
    setSubmitting(true);
    try {
      const payload = mode === 'create' ? { action: 'create', teamName } : { action: 'join', inviteCode };
      const res = await api.post(`/hackathons/${id}/join`, payload);
      const teamId = res.data.team._id;
      // Update auth store with new teamId
      if (user && token) setUser({ ...user, teamId }, token);
      router.push(`/workspace/${teamId}`);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Loading...</div>;
  if (!hackathon) return <div style={{ padding: 40, color: 'var(--error)' }}>Hackathon not found.</div>;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-base)', padding: '40px 24px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <button onClick={() => router.back()} style={{ display: 'flex', alignItems: 'center', gap: 8, border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginBottom: 24 }}>
          <ArrowLeft size={16} /> Back
        </button>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <h1 style={{ fontSize: 28, fontWeight: 700 }}>{hackathon.title}</h1>
            <Badge variant={statusVariant[hackathon.status] as any}>{hackathon.status}</Badge>
          </div>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>{hackathon.description}</p>
          <div style={{ display: 'flex', gap: 20, fontSize: 13, color: 'var(--text-muted)', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={13} /> {new Date(hackathon.startDate).toLocaleDateString()} → {new Date(hackathon.endDate).toLocaleDateString()}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Users size={13} /> {hackathon.teams?.length || 0} teams</span>
            {hackathon.deadline && <DeadlineCountdown deadline={hackathon.deadline} />}
            {isCreator && (
              <button onClick={() => setShowEditDeadline(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Pencil size={12} /> Edit Deadline
              </button>
            )}
          </div>
        </div>

        {/* Join / Create */}
        {!user?.teamId && (
          <Card style={{ padding: 24, marginBottom: 32 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Join this hackathon</h3>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              <Button variant={mode === 'create' ? 'primary' : 'secondary'} size="sm" onClick={() => setMode('create')}>Create team</Button>
              <Button variant={mode === 'join' ? 'primary' : 'secondary'} size="sm" onClick={() => setMode('join')}>Join with code</Button>
            </div>
            {mode === 'create' && (
              <div style={{ display: 'flex', gap: 12 }}>
                <Input placeholder="Team name" value={teamName} onChange={e => setTeamName(e.target.value)} />
                <Button variant="primary" onClick={handleAction} disabled={!teamName.trim() || submitting}>{submitting ? '...' : 'Create'}</Button>
              </div>
            )}
            {mode === 'join' && (
              <div style={{ display: 'flex', gap: 12 }}>
                <Input placeholder="Invite code" value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} />
                <Button variant="primary" onClick={handleAction} disabled={!inviteCode.trim() || submitting}>{submitting ? '...' : 'Join'}</Button>
              </div>
            )}
            {error && <p style={{ color: 'var(--error)', fontSize: 13, marginTop: 12 }}>{error}</p>}
          </Card>
        )}

        {/* Teams list */}
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Teams ({hackathon.teams?.length || 0})</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {(hackathon.teams || []).length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No teams yet. Be the first!</p>
          ) : (
            hackathon.teams.map(team => (
              <Card key={team._id} style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Avatar name={team.name} size="md" />
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 14 }}>{team.name}</p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{team.members?.length || 0} members</p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {team.members?.map(m => <Avatar key={m._id} name={m.name} src={m.avatar} size="sm" />)}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {showEditDeadline && hackathon && (
        <EditDeadlineModal
          hackathonId={hackathon._id}
          currentDeadline={hackathon.deadline}
          onClose={() => setShowEditDeadline(false)}
          onSaved={(newDeadline) => setHackathon(h => h ? { ...h, deadline: newDeadline } : h)}
        />
      )}
    </div>
  );
}
