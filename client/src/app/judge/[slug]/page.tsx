'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Code, PlayCircle, ExternalLink, Users } from 'lucide-react';
import { Badge, Button, Avatar, Skeleton } from '@/components/ui';

interface SubmissionData {
  projectTitle: string;
  projectTagline: string;
  problemStatement: string;
  solutionSummary: string;
  features: { title: string; description: string }[];
  techStack: string[];
  team: { name: string; role: string }[];
  demoLink: string;
  repoLink: string;
  videoLink: string;
  submissionStatus: string;
}

export default function JudgePage() {
  const params = useParams();
  const slug = params.slug as string;
  const [data, setData] = useState<SubmissionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSubmission = async () => {
      try {
        const { judge } = await import('@/lib/api');
        const res = await judge.get(slug);
        const apiData = res.data;

        setData({
          projectTitle: apiData.team?.projectTitle || apiData.team?.name || 'Untitled Project',
          projectTagline: apiData.team?.projectTagline || '',
          problemStatement: apiData.submission?.problemStatement || '',
          solutionSummary: apiData.submission?.solutionSummary || '',
          features: apiData.submission?.features || [],
          techStack: apiData.submission?.techStack || [],
          team: (apiData.team?.members || []).map((m: { name: string; role?: string }) => ({
            name: m.name,
            role: m.role || 'Member',
          })),
          demoLink: apiData.submission?.demoLink || '',
          repoLink: apiData.submission?.repoLink || '',
          videoLink: apiData.submission?.videoLink || '',
          submissionStatus: apiData.submission?.isPublic ? 'published' : 'draft',
        });
      } catch {
        setError('Submission not found or not public.');
      } finally {
        setLoading(false);
      }
    };

    if (slug) fetchSubmission();
  }, [slug]);

  /* ── Loading ── */
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-base)', padding: '80px 24px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <Skeleton width="40%" height={32} style={{ marginBottom: 16 }} />
          <Skeleton width="60%" height={16} style={{ marginBottom: 32 }} />
          <Skeleton width="100%" height={240} style={{ marginBottom: 32, borderRadius: 'var(--radius-xl)' }} />
          <Skeleton width="80%" height={14} style={{ marginBottom: 8 }} />
          <Skeleton width="70%" height={14} />
        </div>
      </div>
    );
  }

  /* ── Error ── */
  if (error || !data) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-base)' }}>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 24, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 12 }}>Submission not found</h2>
          <p style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 24 }}>{error || 'The project you are looking for does not exist or has been removed.'}</p>
          <Link href="/" style={{ fontSize: 14, color: 'var(--accent)', textDecoration: 'none' }}>
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  /* ── Integrity score ── */
  const getIntegrity = (sub: SubmissionData) => {
    let score = 0;
    if (sub.problemStatement) score += 20;
    if (sub.solutionSummary) score += 20;
    if (sub.features.length > 0) score += 20;
    if (sub.techStack.length > 0) score += 15;
    if (sub.repoLink) score += 10;
    if (sub.demoLink) score += 10;
    if (sub.videoLink) score += 5;
    return score;
  };

  const integrity = getIntegrity(data);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
      {/* ═══ Navbar ═══ */}
      <nav style={{
        padding: '24px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
          HackersHeaven <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>Judging View</span>
        </div>
        <Badge variant="gold">Submission</Badge>
      </nav>

      {/* ═══ Main Content ═══ */}
      <main style={{ maxWidth: 840, margin: '0 auto', padding: '64px 24px' }}>
        {/* Hero */}
        <div style={{ marginBottom: 48, textAlign: 'center' }}>
          <h1 style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: 16 }}>
            {data.projectTitle}
          </h1>
          {data.projectTagline && (
            <p style={{ fontSize: 18, color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto 32px', lineHeight: 1.5 }}>
              {data.projectTagline}
            </p>
          )}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
            {data.demoLink && (
              <a href={data.demoLink} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                <Button variant="primary" size="lg">
                  Live Demo <ExternalLink size={16} style={{ marginLeft: 6 }} />
                </Button>
              </a>
            )}
            {data.repoLink && (
              <a href={data.repoLink} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                <Button variant="secondary" size="lg">
                  <Code size={16} style={{ marginRight: 6 }} /> Repository
                </Button>
              </a>
            )}
            {data.videoLink && (
              <a href={data.videoLink} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                <Button variant="ghost" size="lg">
                  <PlayCircle size={16} style={{ marginRight: 6 }} /> Video
                </Button>
              </a>
            )}
          </div>
        </div>

        {/* ═══ Content Grid ═══ */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 280px', gap: 48, alignItems: 'start' }}>
          {/* Left Column */}
          <div>
            {/* Problem & Solution */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, marginBottom: 48 }}>
              <div>
                <h3 style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>
                  Problem Statement
                </h3>
                <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                  {data.problemStatement || 'Not provided.'}
                </p>
              </div>
              <div>
                <h3 style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 12 }}>
                  Solution Summary
                </h3>
                <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                  {data.solutionSummary || 'Not provided.'}
                </p>
              </div>
            </div>

            {/* Features */}
            {data.features.length > 0 && (
              <div>
                <h3 style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 16 }}>
                  Core Features
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {data.features.map((f, i) => (
                    <div key={i} style={{
                      backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-lg)', padding: 20,
                    }}>
                      <h4 style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 6 }}>{f.title}</h4>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{f.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Tech Stack */}
            {data.techStack.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
                <h3 style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>
                  Tech Stack
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {data.techStack.map((tech, i) => (
                    <span key={i} style={{
                      fontSize: 12, padding: '4px 10px', borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)',
                      color: 'var(--accent)', fontWeight: 500,
                    }}>
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Team */}
            {data.team.length > 0 && (
              <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                  <Users size={16} style={{ color: 'var(--text-muted)' }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Team</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {data.team.map((member, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Avatar name={member.name} size="md" />
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{member.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{member.role}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Integrity */}
            <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Submission Integrity
                </h3>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>{integrity}%</span>
              </div>
              <div style={{ height: 4, backgroundColor: 'var(--bg-elevated)', borderRadius: 2, overflow: 'hidden', marginBottom: 16 }}>
                <div style={{ height: '100%', width: `${integrity}%`, backgroundColor: 'var(--accent)', borderRadius: 2, transition: 'width 700ms ease' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { done: !!data.problemStatement, label: 'Problem Statement' },
                  { done: !!data.solutionSummary, label: 'Solution Summary' },
                  { done: data.features.length > 0, label: 'Feature Documentation' },
                  { done: data.techStack.length > 0, label: 'Tech Stack' },
                  { done: !!data.repoLink, label: 'Repository Link' },
                  { done: !!data.demoLink, label: 'Demo Link' },
                  { done: !!data.videoLink, label: 'Video Walkthrough' },
                ].map((item) => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 14, height: 14, borderRadius: '50%',
                      backgroundColor: item.done ? 'var(--success)' : 'var(--bg-elevated)',
                      border: item.done ? 'none' : '1px solid var(--border-default)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 8, color: '#fff',
                    }}>
                      {item.done && '✓'}
                    </div>
                    <span style={{ fontSize: 12, color: item.done ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ═══ Footer ═══ */}
      <footer style={{
        padding: '24px 32px', borderTop: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>HackersHeaven</span>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Judging View</span>
      </footer>
    </div>
  );
}
