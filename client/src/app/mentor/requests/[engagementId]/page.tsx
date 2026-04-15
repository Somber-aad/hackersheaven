'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { mentorAuth, mentorEngagements } from '@/lib/mentorApi';
import { Card, Badge, Avatar, Button, Input } from '@/components/ui';
import { 
  ArrowLeft, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Shield, 
  ChevronRight,
  Info,
  Calendar,
  Users,
  Target
} from 'lucide-react';
import Link from 'next/link';

export default function TeamDetailView() {
  const { engagementId } = useParams();
  const router = useRouter();
  const [engagement, setEngagement] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isResponding, setIsResponding] = useState(false);
  const [responseAction, setResponseAction] = useState<'accept' | 'decline' | null>(null);
  const [responseText, setResponseText] = useState('');
  const [openingWorkspace, setOpeningWorkspace] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await mentorEngagements.getById(engagementId as string);
        setEngagement(res.data);
      } catch (err) {
        console.error('Fetch detail error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [engagementId]);

  const handleRespond = async () => {
    if (!responseAction) return;
    setIsResponding(true);
    try {
      await mentorEngagements.respond(engagementId as string, responseAction, responseText);
      const res = await mentorEngagements.getById(engagementId as string);
      setEngagement(res.data);
      setResponseAction(null);
    } catch (err) {
      console.error('Response error:', err);
    } finally {
      setIsResponding(false);
    }
  };

  const handleOpenWorkspace = async () => {
    try {
      setOpeningWorkspace(true);
      const res = await mentorAuth.workspaceToken(engagementId as string);
      const { token, user, teamId } = res.data || {};

      if (!token || !teamId) {
        alert('Could not open workspace for this team.');
        return;
      }

      localStorage.setItem('hh_token', token);
      if (user) {
        localStorage.setItem('hh_user', JSON.stringify(user));
      }
      document.cookie = `hh_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

      window.location.href = `/workspace/${teamId}`;
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to open workspace');
    } finally {
      setOpeningWorkspace(false);
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading team details...</div>;
  if (!engagement) return <div style={{ color: 'var(--error)' }}>Request not found.</div>;

  const messageFromTeam = typeof engagement?.message === 'string' ? engagement.message.trim() : '';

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <button 
        onClick={() => router.back()}
        style={{ display: 'flex', alignItems: 'center', gap: 8, border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', alignSelf: 'flex-start' }}
      >
        <ArrowLeft size={16} />
        <span>Back to requests</span>
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 32, alignItems: 'start' }}>
        {/* Left Column: Team Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <section>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
              <Avatar name={engagement.teamId?.name || 'T'} size="xl" />
              <div>
                <h1 style={{ fontSize: 32, fontWeight: 700, margin: 0 }}>{engagement.teamId?.name}</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
                   <Badge variant="gold">{engagement.hackathonName}</Badge>
                   <span style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                     <Calendar size={14} />
                     {engagement.hackathonDate ? new Date(engagement.hackathonDate).toLocaleDateString() : 'TBD'}
                   </span>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Project Concept</h3>
            <Card style={{ padding: 24 }}>
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Title</div>
                <div style={{ fontSize: 16, fontWeight: 600 }}>{engagement.projectTitle || 'Untitled Project'}</div>
              </div>
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Problem Statement / Description</div>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                  {engagement.problemStatement || 'No project details provided yet.'}
                </p>
              </div>
            </Card>
          </section>

          <section>
             <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Team Members ({engagement.teamSize})</h3>
             <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
               {/* Leader */}
               <Card style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Avatar name={engagement.leaderId?.name} src={engagement.leaderId?.avatar} size="md" />
                  <div style={{ flex: 1 }}>
                     <p style={{ fontSize: 14, fontWeight: 600 }}>{engagement.leaderId?.name}</p>
                     <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{engagement.leaderId?.email}</p>
                  </div>
                  <Badge variant="gold" style={{ fontSize: 10 }}>Leader</Badge>
               </Card>
               {/* Other members — exclude leader to avoid duplicate */}
               {(engagement.teamId?.members || []).filter((m: any) => m._id !== engagement.leaderId?._id).map((member: any) => (
                 <Card key={member._id} style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar name={member.name} src={member.avatar} size="md" />
                    <div style={{ flex: 1 }}>
                       <p style={{ fontSize: 14, fontWeight: 600 }}>{member.name}</p>
                       <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Member</p>
                    </div>
                 </Card>
               ))}
             </div>
          </section>

          <section>
             <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Required Skills</h3>
             <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
               {(engagement.teamSkills || []).map((skill: string, idx: number) => (
                 <Badge key={idx} variant="secondary" style={{ padding: '6px 12px', fontSize: 13 }}>{skill}</Badge>
               ))}
             </div>
          </section>

          <section>
             <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Message from team</h3>
             <div style={{ 
               padding: '20px 24px', 
               borderRadius: 12, 
               backgroundColor: 'var(--bg-elevated)', 
               borderLeft: '4px solid var(--accent)',
               fontStyle: 'italic',
               color: 'var(--text-secondary)',
               lineHeight: 1.6
             }}>
               "{messageFromTeam || 'No message provided.'}"
             </div>
          </section>
        </div>

        {/* Right Column: Sticky Action Card */}
        <div style={{ position: 'sticky', top: 40 }}>
           <Card style={{ padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Request details</h3>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
                 <Badge variant={getStatusColor(engagement.status) as any} style={{ fontSize: 14, padding: '6px 16px' }}>
                   {engagement.status.toUpperCase().replace('_', ' ')}
                 </Badge>
              </div>

              <div style={{ textAlign: 'center', marginBottom: 24, padding: '20px 0', border: '1px solid var(--border-subtle)', borderRadius: 12, backgroundColor: 'rgba(226, 201, 126, 0.04)' }}>
                 <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>Session rate</div>
                 <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--accent)' }}>₹{engagement.agreedRate}</div>
                 <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>per session</div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 24 }}>
                 {engagement.status === 'pending' ? (
                   <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {responseAction ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                           <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                             {responseAction === 'accept' ? 'Acceptance message' : 'Reason for decline'}
                           </p>
                           <textarea 
                             value={responseText}
                             onChange={(e) => setResponseText(e.target.value)}
                             placeholder={responseAction === 'accept' ? "e.g. Excited to work with you! I can help with X and Y..." : "e.g. I'm currently fully booked this week..."}
                             style={{ 
                               width: '100%', 
                               height: 100, 
                               borderRadius: 8, 
                               backgroundColor: 'var(--bg-base)', 
                               border: '1px solid var(--border-subtle)', 
                               color: 'var(--text-primary)',
                               padding: 12,
                               fontSize: 13,
                               resize: 'none',
                               fontFamily: 'inherit'
                             }}
                           />
                           <div style={{ display: 'flex', gap: 8 }}>
                             <Button 
                               variant={responseAction === 'accept' ? 'primary' : 'danger'} 
                               style={{ flex: 1 }}
                               onClick={handleRespond}
                               disabled={isResponding}
                             >
                               {isResponding ? '...' : 'Confirm'}
                             </Button>
                             <Button variant="ghost" onClick={() => { setResponseAction(null); setResponseText(''); }}>
                               Cancel
                             </Button>
                        </div>
                        </div>
                      ) : (
                        <>
                          <Button variant="primary" style={{ width: '100%' }} onClick={() => setResponseAction('accept')}>
                            Accept request
                          </Button>
                          <Button variant="ghost" style={{ width: '100%', color: '#ef4444' }} onClick={() => setResponseAction('decline')}>
                            Decline
                          </Button>
                        </>
                      )}
                   </div>
                 ) : engagement.status === 'payment_pending' ? (
                   <div style={{ textAlign: 'center' }}>
                      <CheckCircle2 size={32} color="#22c55e" style={{ margin: '0 auto 12px' }} />
                      <p style={{ fontSize: 15, fontWeight: 600, color: '#22c55e', marginBottom: 8 }}>Request accepted</p>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                        Waiting for the team to complete the payment. You'll be notified once done.
                      </p>
                   </div>
                 ) : (engagement.status === 'paid' || engagement.status === 'active') ? (
                   <div style={{ textAlign: 'center' }}>
                      <Shield size={32} color="#22c55e" style={{ margin: '0 auto 12px' }} />
                      <p style={{ fontSize: 15, fontWeight: 600, color: '#22c55e', marginBottom: 8 }}>Payment received</p>
                      <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>₹{engagement.agreedRate}</div>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Payment ID: {engagement.payment?.paymentId?.slice(0, 10)}...
                      </p>

                      <Button
                        variant="primary"
                        style={{ width: '100%', marginTop: 16 }}
                        onClick={handleOpenWorkspace}
                        disabled={openingWorkspace}
                      >
                        {openingWorkspace ? 'Opening…' : 'Open team workspace'}
                      </Button>

                      <Link href="/mentor/earnings" style={{ display: 'block', marginTop: 16, fontSize: 13, color: 'var(--accent)', textDecoration: 'none' }}>
                        View in earnings →
                      </Link>
                   </div>
                 ) : (
                   <div style={{ textAlign: 'center' }}>
                      <XCircle size={32} color="#ef4444" style={{ margin: '0 auto 12px' }} />
                      <p style={{ fontSize: 15, fontWeight: 600, color: '#ef4444' }}>Request declined</p>
                   </div>
                 )}
              </div>
           </Card>

           <div style={{ marginTop: 24, padding: 20, backgroundColor: 'rgba(226, 201, 126, 0.04)', border: '1px solid var(--border-subtle)', borderRadius: 12 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                 <Info size={18} color="var(--accent)" style={{ flexShrink: 0 }} />
                 <div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Note on payments</p>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      Payments are held securely by HackersHeaven. You will be added to the team workspace immediately after successful payment.
                    </p>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
