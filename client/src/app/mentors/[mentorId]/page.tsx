'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import { mentorMarketplace, teamEngagements } from '@/lib/teamMentorApi';
import { Button, Badge, Avatar, Card, Input } from '@/components/ui';
import { 
  Star, 
  Award, 
   Link2, 
   GitBranch, 
   MessageCircle, 
  Globe, 
  CheckCircle2, 
  ChevronRight,
  ShieldCheck,
  Code,
  Layout,
   MessageSquare,
   X
} from 'lucide-react';
import Link from 'next/link';

export default function PublicMentorProfile() {
  const { mentorId } = useParams();
  const params = useParams();
  const workspaceTeamId = params?.teamId as string | undefined;
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
   const searchParams = useSearchParams();
  
  const [mentor, setMentor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [hasRequested, setHasRequested] = useState(false);

  const fetchMentor = useCallback(async () => {
    try {
      const res = await mentorMarketplace.getById(mentorId as string);
         setMentor(res.data?.mentor);
    } catch (err) {
      console.error('Fetch mentor error:', err);
    } finally {
      setLoading(false);
    }
  }, [mentorId]);

  const checkRequestStatus = useCallback(async () => {
    if (!isAuthenticated || !user?.teamId) return;
    try {
      const res = await teamEngagements.listMy();
      const existing = res.data.engagements.find((e: any) => 
        e.mentorId?._id === mentorId && 
        ['pending', 'payment_pending', 'paid', 'active'].includes(e.status)
      );
      setHasRequested(!!existing);
    } catch (err) {
      console.error('Check status error:', err);
    }
  }, [isAuthenticated, mentorId, user?.teamId]);

  useEffect(() => {
    fetchMentor();
    checkRequestStatus();
  }, [fetchMentor, checkRequestStatus]);

   useEffect(() => {
      // If coming from mentors list, open the request modal automatically.
      if (searchParams?.get('request') === '1') {
         setIsModalOpen(true);
      }
   }, [searchParams]);

  const handleSendRequest = async () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (!user?.teamId) {
      alert('Create or join a team before requesting a mentor.');
      return;
    }

    setSending(true);
    try {
      await teamEngagements.request(mentorId as string, {
        message,
        teamId: workspaceTeamId || user?.teamId,
      });
      setHasRequested(true);
      setIsModalOpen(false);
         // Clean up the URL if we were opened via ?request=1
         if (searchParams?.get('request') === '1') {
            router.replace(`/mentors/${mentorId}`);
         }
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to send request");
    } finally {
      setSending(false);
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)', padding: 100, textAlign: 'center' }}>Loading profile...</div>;
  if (!mentor) return <div style={{ color: 'var(--error)', padding: 100, textAlign: 'center' }}>Mentor not found.</div>;

  return (
    <div style={{ backgroundColor: 'var(--bg-base)', minHeight: '100vh', color: 'var(--text-primary)' }}>
      {!workspaceTeamId && (
        <nav style={{ height: 72, borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', padding: '0 40px', backgroundColor: 'var(--bg-base)', position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100 }}>
          <Link href="/" style={{ fontSize: 18, fontWeight: 800, textDecoration: 'none', color: 'var(--text-primary)' }}>HackersHeaven</Link>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 24, alignItems: 'center' }}>
            <Link href="/explore" style={{ fontSize: 14, color: 'var(--text-secondary)', textDecoration: 'none' }}>Explore</Link>
            <Link href="/mentors" style={{ fontSize: 14, color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 600 }}>Mentors</Link>
            <Button variant="secondary" size="sm" onClick={() => router.push('/mentor/login')}>Mentor Hub</Button>
          </div>
        </nav>
      )}
      {!workspaceTeamId && <div style={{ height: 72 }} />}

      {/* Hero Section */}
      <div style={{ borderBottom: '1px solid var(--border-subtle)', padding: '64px 0' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 40px', display: 'grid', gridTemplateColumns: '1fr 340px', gap: 64, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 32 }}>
                  <Avatar name={mentor.name} src={mentor.avatar} size="xl" isMentor />
            <div style={{ flex: 1 }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <h1 style={{ fontSize: 40, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>{mentor.name}</h1>
                  {mentor.isAvailable ? <Badge variant="success">Available</Badge> : <Badge variant="default">Unavailable</Badge>}
               </div>
               <p style={{ fontSize: 20, color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.4 }}>{mentor.headline || 'Hackathon Mentor'}</p>
               
               <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
                  {(mentor.skills || []).map((skill: string) => (
                    <Badge key={skill} variant="secondary" style={{ padding: '6px 14px', fontSize: 14 }}>{skill}</Badge>
                  ))}
               </div>

               <div style={{ display: 'flex', gap: 32 }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Star size={18} color="var(--accent)" fill="var(--accent)" />
                    <span style={{ fontSize: 16, fontWeight: 700 }}>5.0 Rating</span>
                 </div>
                 <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)' }}>
                    <Award size={18} />
                    <span style={{ fontSize: 16 }}>{mentor.hackathonsWon?.length || 0} hackathons won</span>
                 </div>
               </div>
            </div>
          </div>

          <Card style={{ padding: 32, border: '1px solid var(--accent)', backgroundColor: 'rgba(226, 201, 126, 0.04)' }}>
             <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Pay per session</div>
                <div style={{ fontSize: 40, fontWeight: 800, color: 'var(--accent)' }}>₹{mentor.sessionRate}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Taxes included</div>
             </div>

             <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
                <div style={{ display: 'flex', gap: 10, fontSize: 13, color: 'var(--text-secondary)' }}>
                   <ShieldCheck size={16} color="var(--accent)" />
                   <span>Workspace access for the hackathon</span>
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 13, color: 'var(--text-secondary)' }}>
                   <MessageSquare size={16} color="var(--accent)" />
                   <span>Direct chat with mentor</span>
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 13, color: 'var(--text-secondary)' }}>
                   <Code size={16} color="var(--accent)" />
                   <span>Code review and guidance</span>
                </div>
             </div>

             <Button 
                variant="primary" 
                style={{ width: '100%', height: 48, fontSize: 16 }}
                disabled={!mentor.isAvailable || hasRequested}
                onClick={() => setIsModalOpen(true)}
             >
                {hasRequested ? 'Request already sent' : 'Request this mentor'}
             </Button>

             {!isAuthenticated && (
               <p style={{ textAlign: 'center', marginTop: 12, fontSize: 12, color: 'var(--text-muted)' }}>
                 Login to send a request
               </p>
             )}
          </Card>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: 1100, margin: '64px auto', padding: '0 40px', display: 'grid', gridTemplateColumns: '1fr 340px', gap: 64 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>
           <section>
              <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 20 }}>About</h2>
              <p style={{ fontSize: 16, color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {mentor.bio || 'This mentor has not provided a bio yet.'}
              </p>
           </section>

           <section>
              <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 20 }}>Hackathons Won</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                 {(mentor.hackathonsWon || []).map((h: any, i: number) => (
                    <Card key={i} style={{ padding: 20 }}>
                       <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                          <Badge variant="gold">{h.position || 'Winner'}</Badge>
                          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{h.year}</span>
                       </div>
                       <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{h.name}</h4>
                       <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{h.prize || 'Champion'}</p>
                    </Card>
                 ))}
                 {(mentor.hackathonsWon || []).length === 0 && (
                   <div style={{ color: 'var(--text-muted)' }}>No hackathons listed yet.</div>
                 )}
              </div>
           </section>

           <section>
              <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 20 }}>Expertise</h2>
              <Card style={{ padding: 24, display: 'flex', gap: 40 }}>
                 <div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>Primary Role</div>
                    <div style={{ fontSize: 18, fontWeight: 700, textTransform: 'capitalize' }}>{mentor.expertise || 'General'}</div>
                 </div>
                 <div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>Experience</div>
                    <div style={{ fontSize: 18, fontWeight: 700 }}>{mentor.experience || 0} Years</div>
                 </div>
              </Card>
           </section>
        </div>

        <div>
           <section style={{ position: 'sticky', top: 112 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>Social Links</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                 {mentor.socialLinks?.linkedin && (
                   <a href={mentor.socialLinks.linkedin} target="_blank" style={{ textDecoration: 'none' }}>
                      <Button variant="secondary" style={{ width: '100%', justifyContent: 'flex-start', gap: 12, border: '1px solid var(--border-subtle)' }}>
                         <Link2 size={18} /> LinkedIn
                      </Button>
                   </a>
                 )}
                 {mentor.socialLinks?.github && (
                   <a href={mentor.socialLinks.github} target="_blank" style={{ textDecoration: 'none' }}>
                      <Button variant="secondary" style={{ width: '100%', justifyContent: 'flex-start', gap: 12, border: '1px solid var(--border-subtle)' }}>
                         <GitBranch size={18} /> GitHub
                      </Button>
                   </a>
                 )}
                 {mentor.socialLinks?.twitter && (
                   <a href={mentor.socialLinks.twitter} target="_blank" style={{ textDecoration: 'none' }}>
                      <Button variant="secondary" style={{ width: '100%', justifyContent: 'flex-start', gap: 12, border: '1px solid var(--border-subtle)' }}>
                         <MessageCircle size={18} /> Twitter (X)
                      </Button>
                   </a>
                 )}
                 {mentor.socialLinks?.portfolio && (
                   <a href={mentor.socialLinks.portfolio} target="_blank" style={{ textDecoration: 'none' }}>
                      <Button variant="secondary" style={{ width: '100%', justifyContent: 'flex-start', gap: 12, border: '1px solid var(--border-subtle)' }}>
                         <Globe size={18} /> Portfolio
                      </Button>
                   </a>
                 )}
              </div>
           </section>
        </div>
      </div>

      {/* Request Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <Card style={{ width: '100%', maxWidth: 480, padding: 32, position: 'relative' }}>
             <button onClick={() => setIsModalOpen(false)} style={{ position: 'absolute', top: 20, right: 20, border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
             </button>

             <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <Avatar name={mentor.name} src={mentor.avatar} size="lg" isMentor style={{ margin: '0 auto 16px' }} />
                <h3 style={{ fontSize: 20, fontWeight: 700 }}>Request {mentor.name}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>Tell them about your project and how they can help.</p>
             </div>

             <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Hackathon & Project</label>
                  <div style={{ backgroundColor: 'var(--bg-elevated)', padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                     <div style={{ fontSize: 14, fontWeight: 700 }}>{user?.team?.name || 'Your Team'}</div>
                     <div style={{ fontSize: 12, color: 'var(--accent)', marginTop: 2 }}>{user?.team?.hackathonName || 'Current Hackathon'}</div>
                  </div>
                </div>

                <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Message to Mentor</label>
                   <textarea 
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="e.g. Hi! We're building a DeFi app and need help with smart contract security..."
                      style={{ 
                        width: '100%', height: 120, borderRadius: 8, 
                        backgroundColor: 'var(--bg-base)', border: '1px solid var(--border-subtle)', 
                        color: 'var(--text-primary)', padding: 12, fontSize: 14, resize: 'none', fontFamily: 'inherit'
                      }}
                   />
                </div>

                <div style={{ padding: 16, borderRadius: 12, backgroundColor: 'rgba(226, 201, 126, 0.04)', border: '1px solid var(--accent)' }}>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>Session Rate</span>
                      <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent)' }}>₹{mentor.sessionRate}</span>
                   </div>
                   <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>You will only be charged after the mentor accepts.</p>
                </div>

                <Button 
                   variant="primary" 
                   style={{ width: '100%', height: 48 }}
                   onClick={handleSendRequest}
                   disabled={sending || !message.trim()}
                >
                   {sending ? 'Sending...' : 'Send Request'}
                </Button>
             </div>
          </Card>
        </div>
      )}
    </div>
  );
}
