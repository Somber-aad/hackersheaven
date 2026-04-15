'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/authStore';
import { Card, Badge, Button, Avatar, Input } from '@/components/ui';
import {
  Calendar, ArrowRight, Compass, Plus, Hash, LogOut,
  Search, MapPin, Target, Users, Copy, Check,
} from 'lucide-react';
import DeadlineCountdown from '@/components/DeadlineCountdown';

/* ─── types ─────────────────────────────────────────────────────────────── */
type Hackathon = { _id: string; title: string; description: string; startDate: string; endDate: string; deadline?: string; status: string };
type Team      = { _id: string; name: string; hackathonName?: string; deadline?: string; members: { _id: string; name: string; avatar?: string }[]; hackathon: Hackathon | null };
type DashData  = { teams: Team[]; discoverHackathons: Hackathon[] };

interface TeamListing {
  _id: string; hackathonName: string; description: string;
  skillsNeeded: string[]; spotsLeft: number; isOpen: boolean; createdAt: string;
  teamId: { _id: string; name: string; hackathonName: string; members: string[] };
  leaderId: { _id: string; name: string; avatar: string };
  applications: any[];
}

type Tab     = 'myTeams' | 'create' | 'join' | 'find';
type SortKey = 'deadline' | 'az' | 'za';

/* ─── shared style objects (copied verbatim from modals) ─────────────────── */
const label: React.CSSProperties = {
  fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, display: 'block',
};
const dtInput: React.CSSProperties = {
  width: '100%', height: 44, padding: '0 12px', borderRadius: 8,
  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
  color: 'var(--text-primary)', fontSize: 14, outline: 'none',
};
const codeInput: React.CSSProperties = {
  width: '100%', height: 52, padding: '0 16px', borderRadius: 8,
  backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)',
  fontSize: 22, fontFamily: 'monospace', fontWeight: 700,
  letterSpacing: '0.2em', color: 'var(--accent)', textAlign: 'center',
  outline: 'none', textTransform: 'uppercase',
};

/* ─── segmented tab button ───────────────────────────────────────────────── */
function TabBtn({ label: btnLabel, icon, active, onClick }: {
  label: string; icon: React.ReactNode; active: boolean; onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        flex: 1,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
        height: 38, padding: '0 16px', borderRadius: 8,
        fontSize: 13, fontWeight: active ? 600 : 500,
        cursor: 'pointer', transition: 'all 200ms ease',
        border: active ? 'none' : '1px solid var(--border-subtle)',
        backgroundColor: active ? 'var(--accent)' : hovered ? 'var(--bg-elevated)' : 'transparent',
        color: active ? '#0d0d0d' : hovered ? 'var(--text-primary)' : 'var(--text-secondary)',
        boxShadow: active ? '0 2px 8px rgba(0,0,0,0.3)' : 'none',
      }}
    >
      {icon}{btnLabel}
    </button>
  );
}

/* ─── sort pill button ───────────────────────────────────────────────────── */
function SortBtn({ label: sortLabel, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: '4px 12px', borderRadius: 99, fontSize: 12, fontWeight: 500,
        cursor: 'pointer', transition: 'all 200ms ease',
        border: active ? 'none' : '1px solid var(--border-subtle)',
        backgroundColor: active ? 'var(--accent)' : hovered ? 'var(--bg-elevated)' : 'transparent',
        color: active ? '#0d0d0d' : hovered ? 'var(--text-primary)' : 'var(--text-secondary)',
      }}
    >
      {sortLabel}
    </button>
  );
}

/* ─── page ───────────────────────────────────────────────────────────────── */
export default function HomePage() {
  const router = useRouter();
  const { user, token, isAuthenticated, isLoading, logout, setUser } = useAuthStore();

  /* ── dashboard data ── */
  const [data, setData]       = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);

  /* ── tab ── */
  const [activeTab, setActiveTab] = useState<Tab>('myTeams');

  /* ── create team state (lifted from CreateTeamModal) ── */
  const [teamName, setTeamName]               = useState('');
  const [hackathonName, setHackathonName]     = useState('');
  const [deadline, setDeadline]               = useState('');
  const [createLoading, setCreateLoading]     = useState(false);
  const [createError, setCreateError]         = useState('');
  const [inviteCode, setInviteCode]           = useState('');
  const [copied, setCopied]                   = useState(false);
  const [preselectedHackathon, setPreselectedHackathon] = useState<string | undefined>();

  /* ── join team state (lifted from JoinTeamModal) ── */
  const [code, setCode]           = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState('');

  /* ── explore state ── */
  const [listings, setListings]             = useState<TeamListing[]>([]);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [searchHackathon, setSearchHackathon] = useState('');
  const [searchSkill, setSearchSkill]       = useState('');
  const [sortKey, setSortKey]               = useState<SortKey>('deadline');

  /* ── fetch dashboard ── */
  const fetchData = () => {
    setLoading(true);
    api.get('/user/dashboard').then(r => setData(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchData();
  }, [isAuthenticated]);

  /* ── fetch explore listings ── */
  const fetchListings = useCallback(async () => {
    try {
      setExploreLoading(true);
      const params = new URLSearchParams();
      if (searchHackathon) params.append('hackathon', searchHackathon);
      if (searchSkill)     params.append('skill', searchSkill);
      params.append('page', '1');
      params.append('limit', '18');
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/explore/listings?${params.toString()}`
      );
      if (res.ok) { const d = await res.json(); setListings(d.listings); }
    } catch (e) {
      console.error('Failed to fetch listings', e);
    } finally {
      setExploreLoading(false);
    }
  }, [searchHackathon, searchSkill]);

  useEffect(() => {
    if (activeTab === 'find' && !isLoading) fetchListings();
  }, [activeTab, fetchListings, isLoading]);

  /* ── sorted listings ── */
  const sortedListings = [...listings].sort((a, b) => {
    if (sortKey === 'az') return (a.teamId?.name || '').localeCompare(b.teamId?.name || '');
    if (sortKey === 'za') return (b.teamId?.name || '').localeCompare(a.teamId?.name || '');
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  /* ── create team handler (verbatim from CreateTeamModal) ── */
  const handleCreate = async () => {
    if (!teamName.trim()) return;
    if (deadline && new Date(deadline) <= new Date()) {
      setCreateError('Deadline must be in the future');
      return;
    }
    setCreateError('');
    setCreateLoading(true);
    try {
      const res = await api.post('/teams', {
        name: teamName.trim(),
        hackathonName: hackathonName.trim() || undefined,
        hackathonId: preselectedHackathon || undefined,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
      });
      setInviteCode(res.data.team.inviteCode);
      fetchData();
    } catch (err: any) {
      setCreateError(err?.response?.data?.error || 'Failed to create team');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetCreate = () => {
    setTeamName(''); setHackathonName(''); setDeadline('');
    setCreateError(''); setInviteCode(''); setCopied(false);
    setPreselectedHackathon(undefined);
  };

  /* ── join team handler (verbatim from JoinTeamModal) ── */
  const handleJoin = async () => {
    const inviteCode = code.replace(/\s/g, '').toUpperCase();
    if (inviteCode.length < 4) return;
    setJoinError('');
    setJoinLoading(true);
    try {
      const res = await api.post('/teams/join', { inviteCode });
      const teamId = res.data.team._id;
      if (user && token) setUser({ ...user, teamId }, token);
      fetchData();
      router.push(`/workspace/${teamId}`);
    } catch (err: any) {
      setJoinError(err?.response?.data?.error || 'Invalid or expired code');
    } finally {
      setJoinLoading(false);
    }
  };

  /* ── leave team ── */
  const handleLeaveTeam = async (teamId: string) => {
    if (!confirm('Leave this team?')) return;
    try {
      await api.delete(`/teams/${teamId}/leave`);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to leave team');
    }
  };

  /* ── apply to listing ── */
  const joinFromListing = async (listing: TeamListing) => {
    if (!isAuthenticated) {
      router.push(`/login?mode=register&joinListingId=${encodeURIComponent(listing._id)}`);
      return;
    }
    try {
      await api.post(`/explore/listings/${listing._id}/apply`, { message: '' });
      alert('Request sent! The team leader will review your application.');
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to send request');
    }
  };

  /* ── guards ── */
  if (isLoading || loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-base)' }}>
      <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
    </div>
  );
  if (!isAuthenticated) return null;

  const { teams, discoverHackathons } = data || { teams: [], discoverHackathons: [] };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-base)', padding: '32px 24px' }}>
      <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 }}>

        {/* ── Profile card ── */}
        <Card style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Avatar name={user?.name || 'U'} size="xl" />
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 700 }}>{user?.name}</h1>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user?.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => { logout(); router.push('/login'); }}>
            <LogOut size={14} style={{ marginRight: 6 }} /> Logout
          </Button>
        </Card>

        {/* ── Segmented tab control ── */}
        <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
          <TabBtn label="My Teams"    icon={<Users size={14} />}  active={activeTab === 'myTeams'} onClick={() => setActiveTab('myTeams')} />
          <TabBtn label="Create Team" icon={<Plus size={14} />}   active={activeTab === 'create'}  onClick={() => { resetCreate(); setActiveTab('create'); }} />
          <TabBtn label="Join a Team" icon={<Hash size={14} />}   active={activeTab === 'join'}    onClick={() => { setCode(''); setJoinError(''); setActiveTab('join'); }} />
          <TabBtn label="Find Teams"  icon={<Search size={14} />} active={activeTab === 'find'}    onClick={() => setActiveTab('find')} />
        </div>

        {/* ══════════════════════════════════════════════════
            MY TEAMS
        ══════════════════════════════════════════════════ */}
        {activeTab === 'myTeams' && (
          <section>
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
              My Teams <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 400 }}>({teams.length})</span>
            </h2>
            {teams.length === 0 ? (
              <Card style={{ padding: 28, textAlign: 'center' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>You&apos;re not in any team yet. Create or join one above.</p>
              </Card>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {teams.map(team => (
                  <Card key={team._id} style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 700 }}>{team.name}</h3>
                        {team.hackathon ? (
                          <Badge variant={team.hackathon.status === 'ongoing' ? 'success' : team.hackathon.status === 'upcoming' ? 'gold' : 'default'}>
                            {team.hackathon.title}
                          </Badge>
                        ) : team.hackathonName ? (
                          <Badge variant="default">{team.hackathonName}</Badge>
                        ) : null}
                      </div>
                      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-muted)', alignItems: 'center' }}>
                        <span>{team.members?.length || 0} members</span>
                        {team.deadline && <DeadlineCountdown deadline={team.deadline} />}
                        {team.hackathon && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Calendar size={11} /> Ends {new Date(team.hackathon.endDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                      <Button variant="primary" size="sm" onClick={() => router.push(`/workspace/${team._id}`)}>
                        Enter Workspace <ArrowRight size={13} />
                      </Button>
                      <button onClick={() => handleLeaveTeam(team._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--text-muted)', textDecoration: 'underline' }}>
                        Leave team
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* Discover hackathons */}
            {discoverHackathons.length > 0 && (
              <section style={{ marginTop: 32 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Compass size={16} color="var(--accent)" />
                  <h2 style={{ fontSize: 16, fontWeight: 600 }}>Discover Hackathons</h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
                  {discoverHackathons.map(h => (
                    <Card key={h._id} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <h3 style={{ fontSize: 14, fontWeight: 600 }}>{h.title}</h3>
                        <Badge variant={h.status === 'ongoing' ? 'success' : h.status === 'upcoming' ? 'gold' : 'default'}>{h.status}</Badge>
                      </div>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1, lineHeight: 1.5 }}>{h.description || 'No description.'}</p>
                      <p style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={11} /> {new Date(h.startDate).toLocaleDateString()} → {new Date(h.endDate).toLocaleDateString()}
                      </p>
                      {h.deadline && <DeadlineCountdown deadline={h.deadline} />}
                      <Button variant="primary" size="sm" onClick={() => { setPreselectedHackathon(h._id); setActiveTab('create'); }}>
                        Join Hackathon
                      </Button>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </section>
        )}

        {/* ══════════════════════════════════════════════════
            CREATE TEAM — modal content lifted inline
        ══════════════════════════════════════════════════ */}
        {activeTab === 'create' && (
          <Card style={{ padding: 28, maxWidth: 440 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>Create New Team</h2>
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
                <Button variant="primary" onClick={() => { resetCreate(); setActiveTab('myTeams'); }}>Done</Button>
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
                  <input type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} style={dtInput} />
                </div>
                {createError && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{createError}</p>}
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                  <Button variant="ghost" onClick={() => setActiveTab('myTeams')}>Cancel</Button>
                  <Button variant="primary" onClick={handleCreate} disabled={!teamName.trim() || createLoading}>
                    {createLoading ? 'Creating...' : 'Create Team'}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}

        {/* ══════════════════════════════════════════════════
            JOIN TEAM — modal content lifted inline
        ══════════════════════════════════════════════════ */}
        {activeTab === 'join' && (
          <Card style={{ padding: 28, maxWidth: 400 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>Join a Team</h2>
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
                  onKeyDown={e => e.key === 'Enter' && handleJoin()}
                />
              </div>
              {joinError && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{joinError}</p>}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
                <Button variant="ghost" onClick={() => setActiveTab('myTeams')}>Cancel</Button>
                <Button variant="primary" onClick={handleJoin} disabled={code.replace(/\s/g, '').length < 4 || joinLoading}>
                  {joinLoading ? 'Joining...' : 'Join Team'}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* ══════════════════════════════════════════════════
            FIND TEAMS
        ══════════════════════════════════════════════════ */}
        {activeTab === 'find' && (
          <section>
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>Find Teams</h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Browse teams looking for talent and request to join.</p>
            </div>

            {/* Search + Sort row */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 180, maxWidth: 260 }}>
                <Input icon={<MapPin size={15} />} placeholder="Hackathon name" value={searchHackathon} onChange={e => setSearchHackathon(e.target.value)} />
              </div>
              <div style={{ flex: 1, minWidth: 180, maxWidth: 260 }}>
                <Input icon={<Target size={15} />} placeholder="Skill (e.g. React, ML)" value={searchSkill} onChange={e => setSearchSkill(e.target.value)} />
              </div>
              <Button variant="secondary" size="sm" onClick={() => fetchListings()}>
                <Search size={14} style={{ marginRight: 6 }} /> Search
              </Button>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginLeft: 'auto' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 2 }}>Sort:</span>
                <SortBtn label="Deadline ↑" active={sortKey === 'deadline'} onClick={() => setSortKey('deadline')} />
                <SortBtn label="A → Z"      active={sortKey === 'az'}       onClick={() => setSortKey('az')} />
                <SortBtn label="Z → A"      active={sortKey === 'za'}       onClick={() => setSortKey('za')} />
              </div>
            </div>

            {/* Listings */}
            {exploreLoading ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>Loading teams…</div>
            ) : sortedListings.length === 0 ? (
              <div style={{ textAlign: 'center', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '56px 24px' }}>
                <Users size={28} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
                <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 6 }}>No teams found</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Try adjusting your search.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
                {sortedListings.map(listing => {
                  const canApply = isAuthenticated;
                  const skills   = Array.isArray(listing.skillsNeeded) ? listing.skillsNeeded : [];
                  return (
                    <Card key={listing._id} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                      <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                            {listing.teamId?.name || 'Unnamed Team'}
                          </h3>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                            <MapPin size={11} /> {listing.hackathonName}
                          </div>
                        </div>
                        <Badge variant={listing.spotsLeft > 0 ? 'secondary' : 'danger'}>
                          {listing.spotsLeft} spot{listing.spotsLeft !== 1 ? 's' : ''} left
                        </Badge>
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 16, flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {listing.description}
                      </p>
                      <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 7 }}>Required skills</div>
                        {skills.length === 0 ? (
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>None listed</div>
                        ) : (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {skills.slice(0, 4).map((skill, idx) => (
                              <Badge key={idx} variant="ghost" style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>{skill}</Badge>
                            ))}
                            {skills.length > 4 && (
                              <Badge variant="ghost" style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>+{skills.length - 4} more</Badge>
                            )}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <Avatar name={listing.leaderId?.name || 'L'} size="sm" />
                          <span style={{ fontSize: 12, color: 'var(--text-primary)' }}>{listing.leaderId?.name.split(' ')[0]} (Leader)</span>
                        </div>
                        <Button
                          variant="primary" size="sm"
                          disabled={(isAuthenticated && !canApply) || listing.spotsLeft === 0}
                          onClick={() => joinFromListing(listing)}
                        >
                          {!isAuthenticated ? 'Join team' : !canApply ? 'Already in team' : 'Request to Join'}
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        )}

      </div>
    </div>
  );
}
