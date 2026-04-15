'use client';

import { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useParams } from 'next/navigation';
import { PanelRightClose, PanelRightOpen, Rocket, ArrowRight, ExternalLink } from 'lucide-react';
import { useUIStore } from '@/lib/stores/uiStore';
import AIPanel from '@/components/workspace/AIPanel';
import { Button, Input, Card } from '@/components/ui';

interface SubmitData {
  projectTagline: string;
  problemStatement: string;
  solutionSummary: string;
  repoLink: string;
  videoLink: string;
  demoLink: string;
  techStackString: string;
  features: { title: string; description: string }[];
}

export default function SubmitPage() {
  const params = useParams();
  const teamId = params.teamId as string;

  const isAIPanelOpen = useUIStore((s) => s.isAIPanelOpen);
  const toggleAIPanel = useUIStore((s) => s.toggleAIPanel);
  
  const [publishing, setPublishing] = useState(false);
  const [publicUrl, setPublicUrl] = useState<string | null>(null);

  const { register, getValues, reset, control } = useForm<SubmitData>({
    defaultValues: { projectTagline: '', problemStatement: '', solutionSummary: '', repoLink: '', videoLink: '', demoLink: '', techStackString: '', features: [] }
  });

  const { fields: featureFields, append: appendFeature, remove: removeFeature } = useFieldArray({
    control,
    name: 'features'
  });

  useEffect(() => {
    if (!teamId) return;
    import('@/lib/api').then(({ submission }) => {
      submission.get(teamId).then(res => {
          if (res.data.submission) {
            const loaded = { ...res.data.submission };
            loaded.techStackString = (loaded.techStack || []).join(', ');
            reset(loaded);
            if (res.data.submission.isPublic && res.data.submission.publicSlug) {
              setPublicUrl(window.location.origin + '/judge/' + res.data.submission.publicSlug);
            }
         }
      }).catch(err => {
         console.warn('Get submission failed:', err.response?.data?.error || err.message);
      });
    });
  }, [teamId, reset]);

  const handleBlur = () => {
    const data = getValues();
    const payload = {
      ...data,
      techStack: data.techStackString.split(',').map(s => s.trim()).filter(Boolean)
    };
    import('@/lib/api').then(({ submission }) => {
      submission.update(teamId, payload as any).catch(err => {
          console.warn('Autosave failed:', err.response?.data?.error || err.message);
      });
    });
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const { submission } = await import('@/lib/api');
      const res = await submission.publish(teamId);
      if (res.data.publicUrl) {
        setPublicUrl(window.location.origin + res.data.publicUrl);
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to publish project.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, backgroundColor: 'var(--bg-base)' }}>
        {/* ── Top Bar ── */}
        <div style={{ height: 52, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Rocket size={14} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>Submission Builder</span>
          </div>
          <div>
            <Button variant="ghost" size="sm" iconOnly onClick={toggleAIPanel} title={isAIPanelOpen ? 'Close AI panel' : 'Open AI panel'}>
              {isAIPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            </Button>
          </div>
        </div>

        {/* ── Main Area ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>
           <div style={{ maxWidth: 640 }}>
              <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-0.02em' }}>
                Prepare for judging
              </h1>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 32, lineHeight: 1.6 }}>
                Fill out these final details to generate your public submission page. Your progress is saved automatically.
              </p>

              <form style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                 <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>Project Tagline</label>
                   <Input 
                      placeholder="e.g. Stripe meets Linear for hackathons" 
                      {...register('projectTagline')} 
                      onBlur={handleBlur} 
                   />
                 </div>

                 <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>Problem Statement</label>
                   <textarea
                      placeholder="What problem does your project solve?"
                      style={{
                         width: '100%', minHeight: 80, padding: '10px 14px', backgroundColor: 'var(--bg-base)',
                         color: 'var(--text-primary)', border: '1px solid var(--border-default)', 
                         borderRadius: 'var(--radius-md)', fontSize: 14, fontFamily: 'inherit', resize: 'vertical'
                      }}
                      {...register('problemStatement')}
                      onBlur={handleBlur}
                   />
                 </div>

                 <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>Solution Summary</label>
                   <textarea
                      placeholder="How does your project solve this problem?"
                      style={{
                         width: '100%', minHeight: 80, padding: '10px 14px', backgroundColor: 'var(--bg-base)',
                         color: 'var(--text-primary)', border: '1px solid var(--border-default)', 
                         borderRadius: 'var(--radius-md)', fontSize: 14, fontFamily: 'inherit', resize: 'vertical'
                      }}
                      {...register('solutionSummary')}
                      onBlur={handleBlur}
                   />
                 </div>

                 <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>Tech Stack (comma separated)</label>
                   <Input 
                      placeholder="e.g. React, Node.js, MongoDB" 
                      {...register('techStackString')} 
                      onBlur={handleBlur} 
                   />
                 </div>

                 <div>
                   <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                     <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>Feature Documentation</label>
                     <Button type="button" variant="ghost" size="sm" onClick={() => appendFeature({ title: '', description: '' })} style={{ fontSize: 12 }}>+ Add Feature</Button>
                   </div>
                   
                   <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                     {featureFields.map((field, index) => (
                       <div key={field.id} style={{ padding: 12, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                         <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
                           <Input placeholder="Feature Title" {...register(`features.${index}.title` as const)} onBlur={handleBlur} />
                           <Button type="button" variant="ghost" size="sm" onClick={() => { removeFeature(index); setTimeout(handleBlur, 0); }}>Remove</Button>
                         </div>
                         <textarea
                            placeholder="Feature Description"
                            style={{
                               width: '100%', minHeight: 60, padding: '10px 14px', backgroundColor: 'var(--bg-base)',
                               color: 'var(--text-primary)', border: '1px solid var(--border-default)', 
                               borderRadius: 'var(--radius-md)', fontSize: 14, fontFamily: 'inherit', resize: 'vertical'
                            }}
                            {...register(`features.${index}.description` as const)}
                            onBlur={handleBlur}
                         />
                       </div>
                     ))}
                     {featureFields.length === 0 && (
                       <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0', border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
                         No features documented yet. Add some to boost your score.
                       </div>
                     )}
                   </div>
                 </div>
                 
                 <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>GitHub Repository URL</label>
                   <Input 
                      placeholder="https://github.com/..." 
                      {...register('repoLink')} 
                      onBlur={handleBlur} 
                   />
                 </div>

                 <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>Demo Video URL</label>
                   <Input 
                      placeholder="https://youtube.com/..." 
                      {...register('videoLink')} 
                      onBlur={handleBlur} 
                   />
                 </div>

                 <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>Live Demo URL</label>
                   <Input 
                      placeholder="https://our-project.vercel.app" 
                      {...register('demoLink')} 
                      onBlur={handleBlur} 
                   />
                 </div>
              </form>

              <div style={{ margin: '40px 0 24px', borderTop: '1px solid var(--border-subtle)' }} />

              {!publicUrl ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    Ready when you are. You can update details after publishing.
                  </div>
                  <Button variant="primary" size="lg" onClick={handlePublish} disabled={publishing}>
                     {publishing ? 'Publishing...' : 'Publish Submission'} {!publishing && <ArrowRight size={16} />}
                  </Button>
                </div>
              ) : (
                <Card interactive style={{ padding: 24, backgroundColor: 'var(--success-dim)', borderColor: 'var(--success-border)' }}>
                   <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                     <div>
                       <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--success)', marginBottom: 4 }}>Submission Published</div>
                       <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Share this link with judges or post on Devpost.</div>
                     </div>
                     <a href={publicUrl} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                        <Button variant="secondary" size="md">
                           View Page <ExternalLink size={14} style={{ marginLeft: 6 }} />
                        </Button>
                     </a>
                   </div>
                   <div style={{ marginTop: 16, padding: '10px 14px', backgroundColor: 'var(--bg-base)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: 'var(--text-primary)' }}>
                      {publicUrl}
                   </div>
                </Card>
              )}
           </div>
        </div>
      </div>

      {/* ═══ AI Right Panel ═══ */}
      <div style={{ width: isAIPanelOpen ? 320 : 0, flexShrink: 0, backgroundColor: 'var(--bg-surface)', borderLeft: isAIPanelOpen ? '1px solid var(--border-subtle)' : 'none', overflow: 'hidden', transition: 'width 150ms ease' }}>
        <div style={{ width: 320, height: '100%' }}>
          <AIPanel />
        </div>
      </div>
    </>
  );
}
