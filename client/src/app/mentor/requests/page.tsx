'use client';

import { useEffect, useState } from 'react';
import { mentorEngagements } from '@/lib/mentorApi';
import { Card, Badge, Avatar, Button } from '@/components/ui';
import { Search, Clock, Users, ArrowRight, Filter, Inbox } from 'lucide-react';
import Link from 'next/link';

export default function MentorRequests() {
  const [engagements, setEngagements] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await mentorEngagements.getAll();
        setEngagements(res.data.engagements);
        setFiltered(res.data.engagements);
      } catch (err) {
        console.error('Fetch requests error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  useEffect(() => {
    if (activeTab === 'all') {
      setFiltered(engagements);
    } else if (activeTab === 'pending') {
      setFiltered(engagements.filter(e => e.status === 'pending'));
    } else if (activeTab === 'payment') {
      setFiltered(engagements.filter(e => e.status === 'payment_pending'));
    } else if (activeTab === 'active') {
      setFiltered(engagements.filter(e => e.status === 'paid' || e.status === 'active'));
    } else if (activeTab === 'declined') {
      setFiltered(engagements.filter(e => e.status === 'declined'));
    }
  }, [activeTab, engagements]);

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
      case 'paid': return 'Paid';
      case 'active': return 'Active working';
      case 'declined': return 'Declined';
      default: return status;
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading requests...</div>;

  const formatMessagePreview = (value: any) => {
    const text = typeof value === 'string' ? value.trim() : '';
    return text.length > 0 ? text : 'No message provided.';
  };

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'payment', label: 'Payment pending' },
    { id: 'active', label: 'Active' },
    { id: 'declined', label: 'Declined' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700 }}>Team requests</h1>
          <Badge variant="default" style={{ fontSize: 13 }}>{engagements.length}</Badge>
        </div>
        <p style={{ color: 'var(--text-secondary)' }}>Manage all incoming mentorship requests from hackathon teams.</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 16 }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '8px 16px',
              borderRadius: 20,
              fontSize: 14,
              fontWeight: 500,
              border: 'none',
              cursor: 'pointer',
              backgroundColor: activeTab === tab.id ? 'var(--accent)' : 'transparent',
              color: activeTab === tab.id ? 'var(--bg-base)' : 'var(--text-secondary)',
              transition: '150ms'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Requests List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '100px 0', border: '1px dashed var(--border-subtle)', borderRadius: 16 }}>
            <Inbox size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>No requests to show</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Modify your filters or check back later.</p>
          </div>
        ) : (
          filtered.map(eng => (
            <Link key={eng._id} href={`/mentor/requests/${eng._id}`} style={{ textDecoration: 'none' }}>
              <Card style={{ 
                padding: 24, 
                display: 'flex', 
                gap: 24, 
                transition: 'border-color 150ms',
                cursor: 'pointer'
              }}>
                <Avatar name={eng.teamId?.name || 'T'} size="xl" />
                
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{eng.teamId?.name}</h3>
                        <Badge variant="gold">{eng.hackathonName}</Badge>
                      </div>
                      <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 12 }}>{eng.projectTitle || 'Project Title'}</p>
                    </div>
                    <Badge variant={getStatusColor(eng.status) as any}>{getStatusLabel(eng.status)}</Badge>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                    {(eng.teamSkills || []).slice(0, 4).map((skill: string, idx: number) => (
                      <Badge key={idx} variant="secondary" style={{ fontSize: 11 }}>{skill}</Badge>
                    ))}
                    {(eng.teamSkills || []).length > 4 && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>+{eng.teamSkills.length - 4} more</span>}
                  </div>

                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: 16 }}>
                    "{formatMessagePreview(eng.message)}"
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--accent)', fontWeight: 600 }}>
                        <span>₹{eng.agreedRate}</span>
                        <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}>/ session</span>
                     </div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                        <Users size={14} />
                        <span>{eng.teamSize || 1} members</span>
                     </div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                        <Clock size={14} />
                        <span>{new Date(eng.createdAt).toLocaleDateString()}</span>
                     </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center' }}>
                   {eng.status === 'pending' ? (
                     <Button variant="primary" size="sm">View details</Button>
                   ) : (
                     <ArrowRight size={20} color="var(--text-muted)" />
                   )}
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
