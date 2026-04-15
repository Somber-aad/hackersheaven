'use client';

import { useEffect, useState } from 'react';
import { teamEngagements } from '@/lib/teamMentorApi';
import { Card, Badge, Avatar, Button } from '@/components/ui';
import { 
  MessageSquare, 
  Clock, 
  CreditCard, 
  ArrowRight, 
  Inbox,
  CheckCircle2,
  Info
} from 'lucide-react';
import Link from 'next/link';

export default function TeamMentorDashboard() {
  const [engagements, setEngagements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEngagements = async () => {
      try {
        const res = await teamEngagements.listMy();
        setEngagements(res.data.engagements);
      } catch (err) {
        console.error('Fetch team engagements error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEngagements();
  }, []);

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
      case 'pending': return 'Awaiting mentor';
      case 'payment_pending': return 'Approved - Pay now';
      case 'paid': return 'Paid - Active';
      case 'active': return 'Active';
      case 'declined': return 'Declined';
      default: return status;
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading mentor requests...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Mentorship</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Track your team's mentor engagements and requests.</p>
        </div>
        <Link href="/mentors">
          <Button variant="primary">Find new mentor</Button>
        </Link>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {engagements.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '100px 0', border: '1px dashed var(--border-subtle)', borderRadius: 16 }}>
            <Inbox size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>No mentors requested</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Level up your project with expert guidance.</p>
            <Link href="/mentors">
               <Button variant="secondary">Browse Marketplace</Button>
            </Link>
          </div>
        ) : (
          engagements.map(eng => (
            <Card key={eng._id} style={{ padding: 24, display: 'flex', gap: 24, alignItems: 'center' }}>
               <Avatar name={eng.mentorId?.name || 'M'} src={eng.mentorId?.avatar} size="xl" isMentor />
               
               <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                     <h3 style={{ fontSize: 18, fontWeight: 700 }}>{eng.mentorId?.name}</h3>
                     <Badge variant={getStatusColor(eng.status) as any}>{getStatusLabel(eng.status)}</Badge>
                  </div>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>{eng.mentorId?.headline}</p>
                  
                  <div style={{ display: 'flex', gap: 24 }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)' }}>
                        <Clock size={14} />
                        <span>Requested on {new Date(eng.createdAt).toLocaleDateString()}</span>
                     </div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--accent)', fontWeight: 600 }}>
                        <span>Rate: ₹{eng.agreedRate}</span>
                     </div>
                  </div>
               </div>

               <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  {eng.status === 'payment_pending' && (
                    <Link href={`/payment/${eng._id}`}>
                      <Button variant="primary" icon={<CreditCard size={16} />}>
                        Pay ₹{eng.agreedRate}
                      </Button>
                    </Link>
                  )}
                  {eng.status === 'paid' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#22c55e', fontSize: 14, fontWeight: 600 }}>
                       <CheckCircle2 size={18} />
                       <span>Active in channels</span>
                    </div>
                  )}
                  {eng.status === 'pending' && (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Waiting for acceptance</span>
                  )}
               </div>
            </Card>
          ))
        )}
      </div>

      <div style={{ padding: 24, borderRadius: 16, backgroundColor: 'rgba(226, 201, 126, 0.04)', border: '1px solid var(--border-subtle)' }}>
         <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: 'rgba(226, 201, 126, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', flexShrink: 0 }}>
               <Info size={20} />
            </div>
            <div>
               <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>How mentorship works</h4>
               <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 700 }}>
                 Once you request a mentor and they accept, you'll need to complete the session payment. 
                 After payment, the mentor is immediately added to your team workspace where they can chat with you, 
                 access your files, and join your calls.
               </p>
            </div>
         </div>
      </div>
    </div>
  );
}
