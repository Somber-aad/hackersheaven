'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import { useIsTeamLeader } from '@/lib/hooks/useIsTeamLeader';
import { Card, Button, Avatar, Badge } from '@/components/ui';
import { Search, Award } from 'lucide-react';
import Link from 'next/link';
import { teamEngagements } from '@/lib/teamMentorApi';

type Engagement = {
  _id: string;
  status: string;
  createdAt?: string;
  mentorId?: { _id: string; name?: string; avatar?: string };
};

export default function WorkspaceMentorsDashboard() {
  const { teamId } = useParams();
  const { user } = useAuthStore();
  const isLeader = useIsTeamLeader();
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEngagements = useCallback(async () => {
    try {
      setLoading(true);
      const res = await teamEngagements.listMy();
      setEngagements(res.data.engagements || []);
    } catch (error) {
      console.error('Failed to fetch team mentor engagements', error);
      setEngagements([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEngagements();
  }, [fetchEngagements, user?.teamId]);

  const sortedEngagements = useMemo(() => {
    const list = Array.isArray(engagements) ? [...engagements] : [];
    list.sort((a, b) => {
      const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bt - at;
    });
    return list;
  }, [engagements]);

  if (loading) return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Loading...</div>;

  return (
    <div style={{ padding: 32, maxWidth: 800 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
          Mentor Engagements
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          Manage your team&apos;s requests for mentorship and expert guidance.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 32 }}>
        <Link href={`/workspace/${teamId}/mentors/browse`} style={{ textDecoration: 'none' }}>
           <Button variant="primary">
              <Search size={16} style={{ marginRight: 8 }}/> Browse Mentors
           </Button>
        </Link>
      </div>

      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 500, color: 'var(--text-primary)' }}>Your Mentor Requests</h2>
      </div>

      {engagements.length === 0 ? (
        <Card style={{ padding: 32, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Award size={48} style={{ color: 'var(--text-muted)', marginBottom: 16 }} />
          <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>No active mentors</h3>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16, maxWidth: 300 }}>
             Your team hasn&apos;t requested any mentors yet. Find an expert to guide you to victory.
          </p>
          <Link href={`/workspace/${teamId}/mentors/browse`} style={{ textDecoration: 'none' }}>
             <Button variant="secondary" size="sm">Find a Mentor</Button>
          </Link>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sortedEngagements.map((eng) => (
            <Card key={eng._id} style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                 <Avatar name={eng.mentorId?.name || 'M'} src={eng.mentorId?.avatar} size="lg" isMentor />
                 <div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                       {eng.mentorId?.name || 'Mentor'}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                       Requested {eng.createdAt ? new Date(eng.createdAt).toLocaleDateString() : '—'}
                    </div>
                 </div>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {eng.status === 'active' ? (
                  <Badge variant="success" style={{ padding: '6px 12px' }}>Working with your team</Badge>
                ) : eng.status === 'pending' ? (
                  <Badge variant="info" style={{ padding: '6px 12px' }}>Awaiting response</Badge>
                ) : eng.status === 'payment_pending' ? (
                  <Badge variant="gold" style={{ padding: '6px 12px' }}>Payment pending</Badge>
                ) : eng.status === 'paid' ? (
                  <Badge variant="success" style={{ padding: '6px 12px' }}>Paid</Badge>
                ) : eng.status === 'declined' ? (
                  <Badge variant="ghost" style={{ padding: '6px 12px' }}>Declined</Badge>
                ) : eng.status === 'cancelled' ? (
                  <Badge variant="ghost" style={{ padding: '6px 12px' }}>Cancelled</Badge>
                ) : eng.status === 'completed' ? (
                  <Badge variant="ghost" style={{ padding: '6px 12px' }}>Completed</Badge>
                ) : (
                  <Badge variant="ghost" style={{ padding: '6px 12px' }}>{eng.status}</Badge>
                )}

                {eng.status === 'payment_pending' && isLeader && (
                  <Link href={`/payment/${eng._id}`} style={{ textDecoration: 'none' }}>
                    <Button variant="primary" size="sm">Pay now</Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
