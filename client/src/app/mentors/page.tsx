'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import { useIsTeamLeader } from '@/lib/hooks/useIsTeamLeader';
import { Card, Button, Badge, Avatar, Input } from '@/components/ui';
import { Search, Star, Award, GraduationCap } from 'lucide-react';
import Link from 'next/link';
import { mentorMarketplace, teamEngagements } from '@/lib/teamMentorApi';

interface MentorPublic {
  _id: string;
  name: string;
  avatar?: string;
  headline?: string;
  bio?: string;
  skills?: string[];
  hackathonsWon?: { name?: string; year?: number; prize?: string; position?: string }[];
  socialLinks?: { linkedin?: string; github?: string; twitter?: string; portfolio?: string };
  rating?: number;
  sessionRate?: number;
  hourlyRate?: number;
  isAvailable?: boolean;
  totalSessions?: number;
}

type EngagementRow = {
  _id: string;
  status: string;
  mentorId?: { _id: string };
};

export default function MentorMarketplace({ workspaceTeamId }: { workspaceTeamId?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const isLeader = useIsTeamLeader();

  const mentorProfileUrl = (mentorId: string) =>
    workspaceTeamId
      ? `/workspace/${workspaceTeamId}/mentors/${mentorId}`
      : `/mentors/${mentorId}`;

  const mentorRequestUrl = (mentorId: string) =>
    workspaceTeamId
      ? `/workspace/${workspaceTeamId}/mentors/${mentorId}?request=1`
      : `/mentors/${mentorId}?request=1`;
  const [mentors, setMentors] = useState<MentorPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchSkill, setSearchSkill] = useState('');

  const [myEngagements, setMyEngagements] = useState<EngagementRow[]>([]);

  const fetchMentors = useCallback(async (skill?: string) => {
    try {
      setLoading(true);
      const res = await mentorMarketplace.list({
        skill: skill || undefined,
        page: 1,
        limit: 18,
      });
      setMentors(res.data.mentors || []);
    } catch (error) {
      console.error('Failed to fetch mentors', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMyEngagements = useCallback(async () => {
    try {
      const res = await teamEngagements.listMy();
      setMyEngagements(res.data.engagements || []);
    } catch {
      setMyEngagements([]);
    }
  }, []);

  useEffect(() => {
    if (!isLoading) {
      fetchMentors();
      if (isAuthenticated) {
        fetchMyEngagements();
      } else {
        setMyEngagements([]);
      }
    }
  }, [fetchMentors, fetchMyEngagements, isAuthenticated, isLoading]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchMentors(searchSkill);
  };

  const handleRequestClick = async (mentor: MentorPublic) => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (!user?.teamId) {
      alert('Create or join a team before requesting a mentor.');
      return;
    }
    
    if (!isLeader) {
      alert("Only team leaders can request a mentor for their team.");
      return;
    }

    // Use the mentor profile's existing request modal so the team can include a message.
    router.push(mentorRequestUrl(mentor._id));
  };

  return (
    <div style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {!pathname?.includes('/workspace/') && (
        <>
          <nav style={{
            position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
            height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0 32px',
            backgroundColor: 'var(--bg-base)',
            borderBottom: '1px solid var(--border-subtle)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
              <Link href="/" style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', textDecoration: 'none', letterSpacing: '-0.02em' }}>
                HackersHeaven
              </Link>
              <div style={{ display: 'flex', gap: 24 }}>
                <Link href="/explore" style={{ fontSize: 14, color: 'var(--text-secondary)', textDecoration: 'none', transition: 'color 150ms' }}>
                  Explore Teams
                </Link>
                <Link href="/mentors" style={{ fontSize: 14, color: 'var(--text-primary)', textDecoration: 'none', transition: 'color 150ms' }}>
                  Mentors
                </Link>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {isAuthenticated ? (
                user?.isMentor ? (
                   <Link href={user.teamId ? `/workspace/${user.teamId}/mentors` : '/'} style={{ textDecoration: 'none' }}>
                     <Button variant="secondary" size="sm">Go to Workspace</Button>
                   </Link>
                ) : (
                   <Link href="/mentor/login" style={{ textDecoration: 'none' }}>
                     <Button variant="secondary" size="sm">Mentor Hub</Button>
                   </Link>
                )
              ) : (
                <Link href="/login" style={{ textDecoration: 'none' }}>
                  <Button variant="primary" size="sm">Get started</Button>
                </Link>
              )}
            </div>
          </nav>
          <div style={{ height: 72, flexShrink: 0 }} />
        </>
      )}

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px', width: '100%' }}>
        {/* Header Section */}
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
             <Badge variant="gold"><GraduationCap size={14} style={{ marginRight: 6 }}/> Verified Mentors</Badge>
          </div>
          <h1 style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 12 }}>
            Find a Mentor
          </h1>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto' }}>
            Get guidance from experienced developers who have won hackathons. Request them to join your team for expert consultation.
          </p>
        </div>

        {/* Search Section */}
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 16, marginBottom: 40, justifyContent: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: '100%', maxWidth: 400 }}>
            <Input 
              icon={<Search size={16} />}
              placeholder="Filter by Skill (e.g. React, UI/UX, Smart Contracts)" 
              value={searchSkill}
              onChange={(e) => setSearchSkill(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary">Search</Button>
        </form>

        {/* Mentor Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>Loading mentors...</div>
        ) : mentors.length === 0 ? (
          <div style={{ textAlign: 'center', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '64px 24px' }}>
            <GraduationCap size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: 18, fontWeight: 500, marginBottom: 8 }}>No mentors found</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Try adjusting your skill filter.</p>
          </div>
        ) : (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', 
            gap: 24 
          }}>
            {mentors.map(mentor => {
              const hasRequested =
                isAuthenticated &&
                user?.teamId &&
                myEngagements.some(
                  (e) =>
                    e.mentorId?._id === mentor._id &&
                    ['pending', 'payment_pending', 'paid', 'active'].includes(e.status)
                );
              
              return (
                <Card 
                  key={mentor._id} 
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    height: '100%',
                    position: 'relative',
                    transition: 'all 150ms ease',
                    border: '1px solid var(--border-subtle)',
                    overflow: 'hidden'
                  }}
                >
                  {!mentor.isAvailable && (
                    <div style={{
                      position: 'absolute', inset: 0, zIndex: 10,
                      backgroundColor: 'rgba(8, 12, 20, 0.7)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      backdropFilter: 'blur(2px)'
                    }}>
                      <Badge variant="default" style={{ padding: '8px 16px', fontSize: 13 }}>Currently unavailable</Badge>
                    </div>
                  )}

                  <div style={{ padding: 24, flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 16 }}>
                      <Avatar name={mentor.name || 'M'} src={mentor.avatar} size="xl" isMentor />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {mentor.name}
                          </h3>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent)', fontSize: 13, fontWeight: 700 }}>
                            <Star size={14} fill="currentColor" />
                            {(mentor.rating || 5).toFixed(1)}
                          </div>
                        </div>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {mentor.headline || 'Mentoring teams for upcoming hackathons.'}
                        </p>
                      </div>
                    </div>

                    {mentor.hackathonsWon && mentor.hackathonsWon.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--accent)', marginBottom: 16, fontWeight: 500 }}>
                        <Award size={14} /> Won {mentor.hackathonsWon.length} hackathon{mentor.hackathonsWon.length > 1 ? 's' : ''}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 'auto' }}>
                      {(mentor.skills || []).slice(0,5).map((skill, idx) => (
                        <Badge key={idx} variant="secondary" style={{ fontSize: 11, padding: '2px 8px' }}>
                          {skill}
                        </Badge>
                      ))}
                      {(mentor.skills || []).length > 5 && (
                         <Badge variant="ghost" style={{ fontSize: 11 }}>+{(mentor.skills || []).length - 5} more</Badge>
                      )}
                    </div>

                    <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, marginBottom: 16 }}>
                         <span style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)' }}>₹{mentor.sessionRate || 0}</span>
                         <span style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>/ session</span>
                      </div>

                      <div style={{ display: 'flex', gap: 12 }}>
                        <Link href={mentorProfileUrl(mentor._id)} style={{ textDecoration: 'none', flex: 1 }}>
                          <Button variant="secondary" style={{ width: '100%', border: 'none', backgroundColor: 'var(--bg-elevated)' }}>
                            View Profile
                          </Button>
                        </Link>
                        <Button 
                          variant="primary" 
                          style={{ flex: 1 }}
                          disabled={!!hasRequested || !mentor.isAvailable || (isAuthenticated && !isLeader)}
                          onClick={(e) => {
                             e.stopPropagation();
                             handleRequestClick(mentor);
                          }}
                        >
                          {hasRequested ? 'Request sent' : 'Request mentor'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
