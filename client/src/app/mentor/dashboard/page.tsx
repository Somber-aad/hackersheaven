'use client';

import { useEffect, useState } from 'react';
import { useMentorAuthStore } from '@/lib/stores/mentorAuthStore';
import { mentorAuth, mentorEngagements, mentorNotifications } from '@/lib/mentorApi';
import { Card, Badge, Button, Avatar } from '@/components/ui';
import { 
  TrendingUp, 
  Users, 
  Clock, 
  Star, 
  ChevronRight, 
  MessageSquare, 
  DollarSign,
  Bell
} from 'lucide-react';
import Link from 'next/link';

export default function MentorDashboard() {
  const { mentor, setUnreadCount, updateMentor } = useMentorAuthStore();
  const [engagements, setEngagements] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [stats, setStats] = useState({
    pendingCount: 0,
    activeCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [meRes, engRes, notifRes] = await Promise.all([
          mentorAuth.me(),
          mentorEngagements.getAll(),
          mentorNotifications.getAll(),
        ]);

        // Refresh mentor stats (earnings/sessions/rating/etc) after events like payments.
        updateMentor(meRes.data);
        
        setEngagements(engRes.data.engagements.slice(0, 5));
        setNotifications(notifRes.data.notifications.slice(0, 8));
        setUnreadCount(typeof notifRes.data.unreadCount === 'number' ? notifRes.data.unreadCount : (meRes.data?.unreadCount || 0));

        const pending = engRes.data.engagements.filter((e: any) => e.status === 'pending').length;
        const active = engRes.data.engagements.filter((e: any) => e.status === 'active' || e.status === 'paid').length;
        setStats({ pendingCount: pending, activeCount: active });
      } catch (err) {
        console.error('Dashboard data fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [setUnreadCount, updateMentor]);

  const handleMarkAllRead = async () => {
    try {
      await mentorNotifications.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Mark all read error:', err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'warning';
      case 'payment_pending': return 'info';
      case 'paid': 
      case 'active': return 'success';
      case 'declined': return 'error';
      default: return 'default';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Awaiting response';
      case 'payment_pending': return 'Payment pending';
      case 'paid': return 'Payment received';
      case 'active': return 'Active';
      case 'declined': return 'Declined';
      default: return status;
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading records...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Welcome back, {mentor?.name?.split(' ')[0]}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>You have {stats.pendingCount} new requests waiting for your attention.</p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <Card style={{ padding: 20 }}>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>Lifetime earnings</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)', marginBottom: 4 }}>
            ₹{mentor?.totalEarnings?.toLocaleString('en-IN') || 0}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{mentor?.totalSessions || 0} sessions completed</div>
        </Card>

        <Card style={{ padding: 20 }}>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>Pending requests</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: stats.pendingCount > 0 ? 'var(--accent)' : 'var(--text-primary)', marginBottom: 4 }}>
            {stats.pendingCount}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Awaiting your response</div>
        </Card>

        <Card style={{ padding: 20 }}>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>Active teams</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            {stats.activeCount}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Currently mentoring</div>
        </Card>

        <Card style={{ padding: 20 }}>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>Mentor rating</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
            {mentor?.rating?.toFixed(1) || '5.0'} / 5
          </div>
          <div style={{ display: 'flex', gap: 2 }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} size={14} fill={s <= (mentor?.rating || 5) ? 'var(--accent)' : 'none'} color="var(--accent)" />
            ))}
          </div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 24 }}>
        {/* Recent Requests */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>Recent requests</h2>
            <Link href="/mentor/requests" style={{ fontSize: 13, color: 'var(--accent)', textDecoration: 'none' }}>View all →</Link>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {engagements.length === 0 ? (
              <Card style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                No requests found. Check back later!
              </Card>
            ) : (
              engagements.map((eng) => (
                <Link key={eng._id} href={`/mentor/requests/${eng._id}`} style={{ textDecoration: 'none' }}>
                  <Card style={{ 
                    padding: '12px 16px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 16,
                    cursor: 'pointer',
                    transition: 'border-color 150ms',
                  }}>
                    <Avatar name={eng.teamId?.name || 'T'} size="md" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                        <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {eng.teamId?.name}
                        </h4>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {new Date(eng.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {eng.teamId?.hackathonName || 'General Mentorship'}
                      </p>
                      <Badge variant={getStatusColor(eng.status) as any} style={{ fontSize: 10 }}>
                        {getStatusLabel(eng.status)}
                      </Badge>
                    </div>
                    <ChevronRight size={16} color="var(--text-muted)" />
                  </Card>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Notifications */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>Notifications</h2>
            <button 
              onClick={handleMarkAllRead}
              style={{ fontSize: 13, color: 'var(--text-muted)', border: 'none', background: 'none', cursor: 'pointer' }}
            >
              Mark all read
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {notifications.length === 0 ? (
              <Card style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                Your notification inbox is empty.
              </Card>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif._id} 
                  style={{ 
                    padding: '14px 16px', 
                    backgroundColor: notif.isRead ? 'transparent' : 'rgba(226, 201, 126, 0.04)',
                    borderLeft: notif.isRead ? 'none' : '3px solid var(--accent)',
                    borderBottom: '1px solid var(--border-subtle)',
                    transition: '150ms'
                  }}
                >
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{ 
                      width: 8, height: 8, borderRadius: '50%', marginTop: 5,
                      backgroundColor: notif.type === 'team_request' ? 'var(--accent)' : notif.type === 'payment_received' ? '#22c55e' : '#3b82f6'
                    }} />
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{notif.title}</p>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {notif.message}
                      </p>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                        {new Date(notif.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
