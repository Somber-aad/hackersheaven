'use client';

import { useEffect, useState, useRef } from 'react';
import { mentorProfile } from '@/lib/mentorApi';
import { Card, Badge, Avatar, Button, Input } from '@/components/ui';
import {
   Camera,
   Plus,
   X,
   Link2,
   GitBranch,
   MessageCircle,
   Globe,
   Save,
  ExternalLink,
  CheckCircle2,
  Info
} from 'lucide-react';

export default function MentorProfileEditor() {
  const [profile, setProfile] = useState<any>(null);
   const profileRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSavedMsg, setShowSavedMsg] = useState(false);
  const saveTimeout = useRef<any>(null);

  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await mentorProfile.get();
            profileRef.current = res.data;
            setProfile(res.data);
      } catch (err) {
        console.error('Fetch profile error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();

      return () => {
         if (saveTimeout.current) clearTimeout(saveTimeout.current);
      };
  }, []);

  const handleUpdate = (path: string, value: any) => {
    setProfile((prev: any) => {
      const newProfile = { ...prev };
      if (path.includes('.')) {
        const [parent, child] = path.split('.');
        newProfile[parent] = { ...newProfile[parent], [child]: value };
      } else {
        newProfile[path] = value;
      }

         profileRef.current = newProfile;
      return newProfile;
    });

    // Debounced auto-save
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(() => {
         saveProfile(profileRef.current);
    }, 2000);
  };

   const saveProfile = async (nextProfile?: any) => {
      // If called as an event handler (e.g. onClick={saveProfile}), React passes a
      // SyntheticEvent which contains circular references and can't be JSON-stringified.
      if (nextProfile && typeof nextProfile === 'object' && 'preventDefault' in nextProfile) {
         (nextProfile as any).preventDefault?.();
         nextProfile = undefined;
      }

      const payload = nextProfile || profileRef.current || profile;
      if (!payload) return;

    setSaving(true);
    try {
         const res = await mentorProfile.update(payload);
         profileRef.current = res.data;
      setProfile(res.data);
      setShowSavedMsg(true);
      setTimeout(() => setShowSavedMsg(false), 3000);
    } catch (err) {
      console.error('Save error:', err);
    } finally {
      setSaving(false);
    }
  };

  const addSkill = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && skillInput.trim()) {
      const newSkills = [...(profile.skills || []), skillInput.trim()];
      handleUpdate('skills', newSkills);
      setSkillInput('');
    }
  };

  const removeSkill = (skill: string) => {
    const newSkills = profile.skills.filter((s: string) => s !== skill);
    handleUpdate('skills', newSkills);
  };

  const togglePublish = async () => {
    try {
         // Ensure the latest edits are persisted so the server can accurately
         // compute `isProfileComplete` before publishing.
         const draft = profileRef.current || profile;
         if (draft) {
            const saved = await mentorProfile.update(draft);
            profileRef.current = saved.data;
            setProfile(saved.data);
         }

         const latest = profileRef.current || profile;
         if (!latest) return;

         if (latest.isPublished) {
            await mentorProfile.unpublish();
         } else {
            if (!latest.isProfileComplete) {
               alert('Complete your profile (headline, bio, skills, session rate, and at least one social link) before publishing.');
               return;
            }
            await mentorProfile.publish();
         }

         // Refresh from server to reflect truth.
         const refreshed = await mentorProfile.get();
         profileRef.current = refreshed.data;
         setProfile(refreshed.data);
    } catch (err: any) {
        alert(err.response?.data?.error || "Failed to toggle publish status");
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading profile...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Profile Editor</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Fill in your details to appear on the marketplace.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
           {showSavedMsg && <span style={{ color: '#22c55e', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle2 size={14} /> Saved</span>}
                <Button variant="primary" onClick={() => saveProfile()} disabled={saving}>
             {saving ? 'Saving...' : 'Save Profile'}
           </Button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 32, alignItems: 'start' }}>
        {/* Left: Editor Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <section>
             <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Basic Info</h3>
             <Card style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                   <div style={{ position: 'relative' }}>
                      <Avatar name={profile.name} src={profile.avatar} size="xl" isMentor />
                      <button style={{ position: 'absolute', bottom: 0, right: 0, width: 32, height: 32, borderRadius: '50%', backgroundColor: 'var(--accent)', border: '2px solid var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                         <Camera size={14} color="var(--bg-base)" />
                      </button>
                   </div>
                   <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Full Name (Read-only)</label>
                      <Input value={profile.name} readOnly style={{ opacity: 0.7 }} />
                   </div>
                </div>

                <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Headline</label>
                   <Input 
                      value={profile.headline || ''} 
                      onChange={(e) => handleUpdate('headline', e.target.value)}
                      placeholder="e.g. Winner of ETHGlobal 2024 | Fullstack Engineer at Google"
                      maxLength={120}
                   />
                   <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{(profile.headline || '').length}/120</div>
                </div>

                <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Bio</label>
                   <textarea 
                      value={profile.bio || ''} 
                      onChange={(e) => handleUpdate('bio', e.target.value)}
                      placeholder="Tell teams about your hackathon experience and how you can help them..."
                      style={{ 
                        width: '100%', 
                        height: 120, 
                        borderRadius: 8, 
                        backgroundColor: 'var(--bg-base)', 
                        border: '1px solid var(--border-subtle)', 
                        color: 'var(--text-primary)',
                        padding: 12,
                        fontSize: 14,
                        resize: 'none',
                        fontFamily: 'inherit'
                      }}
                   />
                   <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{(profile.bio || '').length}/800</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                   <div>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Expertise</label>
                      <select 
                        value={profile.expertise} 
                        onChange={(e) => handleUpdate('expertise', e.target.value)}
                        style={{ width: '100%', height: 42, borderRadius: 8, backgroundColor: 'var(--bg-base)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)', padding: '0 12px' }}
                      >
                         <option value="fullstack">Fullstack</option>
                         <option value="frontend">Frontend</option>
                         <option value="backend">Backend</option>
                         <option value="ml">Machine Learning</option>
                         <option value="design">Design / UI/UX</option>
                         <option value="devops">DevOps</option>
                         <option value="blockchain">Blockchain</option>
                      </select>
                   </div>
                   <div>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Experience (Years)</label>
                      <Input 
                        type="number" 
                        value={profile.experience || 0} 
                        onChange={(e) => handleUpdate('experience', parseInt(e.target.value))}
                      />
                   </div>
                </div>
             </Card>
          </section>

          <section>
             <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Skills</h3>
             <Card style={{ padding: 24 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                   {(profile.skills || []).map((skill: string) => (
                      <Badge key={skill} variant="secondary" style={{ padding: '6px 10px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                         {skill}
                         <button onClick={() => removeSkill(skill)} style={{ border: 'none', background: 'none', padding: 0, color: 'inherit', cursor: 'pointer', display: 'flex' }}>
                            <X size={14} />
                         </button>
                      </Badge>
                   ))}
                </div>
                <Input 
                   value={skillInput}
                   onChange={(e) => setSkillInput(e.target.value)}
                   onKeyDown={addSkill}
                   placeholder="Type a skill and press Enter" 
                />
             </Card>
          </section>

          <section>
             <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Marketplace Settings</h3>
             <Card style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                   <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 6 }}>Session Rate (INR)</label>
                   <div style={{ position: 'relative' }}>
                      <div style={{ position: 'absolute', left: 14, top: 12, color: 'var(--accent)', fontWeight: 700 }}>₹</div>
                      <Input 
                        type="number" 
                        value={profile.sessionRate || 0} 
                        onChange={(e) => handleUpdate('sessionRate', parseInt(e.target.value))}
                        style={{ paddingLeft: 30 }}
                      />
                   </div>
                   <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                     This is the flat fee teams will pay per session with you.
                   </p>
                </div>

                <div style={{ padding: 16, borderRadius: 12, backgroundColor: 'rgba(226, 201, 126, 0.04)', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                   <div>
                      <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>Public Availability</p>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>If OFF, you won't show up in the marketplace</p>
                   </div>
                   <div 
                      onClick={() => handleUpdate('isAvailable', !profile.isAvailable)}
                      style={{ 
                        width: 44, height: 24, borderRadius: 12, 
                        backgroundColor: profile.isAvailable ? 'var(--accent)' : 'var(--bg-elevated)', 
                        position: 'relative', cursor: 'pointer', transition: '200ms'
                      }}
                   >
                      <div style={{ 
                        width: 18, height: 18, borderRadius: '50%', backgroundColor: profile.isAvailable ? 'var(--bg-base)' : 'var(--text-muted)',
                        position: 'absolute', top: 3, left: profile.isAvailable ? 23 : 3, transition: '200ms'
                      }} />
                   </div>
                </div>
             </Card>
          </section>

          <section>
             <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Social Links</h3>
             <Card style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                   <div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                         <Link2 size={14} /> LinkedIn
                      </label>
                      <Input 
                         value={profile.socialLinks?.linkedin || ''} 
                         onChange={(e) => handleUpdate('socialLinks.linkedin', e.target.value)}
                         placeholder="linkedin.com/in/..."
                      />
                   </div>
                   <div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                         <GitBranch size={14} /> GitHub
                      </label>
                      <Input 
                         value={profile.socialLinks?.github || ''} 
                         onChange={(e) => handleUpdate('socialLinks.github', e.target.value)}
                         placeholder="github.com/..."
                      />
                   </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                   <div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                         <MessageCircle size={14} /> Twitter (X)
                      </label>
                      <Input 
                         value={profile.socialLinks?.twitter || ''} 
                         onChange={(e) => handleUpdate('socialLinks.twitter', e.target.value)}
                         placeholder="twitter.com/..."
                      />
                   </div>
                   <div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                         <Globe size={14} /> Portfolio
                      </label>
                      <Input 
                         value={profile.socialLinks?.portfolio || ''} 
                         onChange={(e) => handleUpdate('socialLinks.portfolio', e.target.value)}
                         placeholder="yourwebsite.com"
                      />
                   </div>
                </div>
             </Card>
          </section>
        </div>

        {/* Right: Live Preview & Publish */}
        <div style={{ position: 'sticky', top: 40, display: 'flex', flexDirection: 'column', gap: 24 }}>
           <section>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Marketplace Preview</h3>
              <Card style={{ padding: 24, border: '1px solid var(--accent)' }}>
                 <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                    <Avatar name={profile.name} src={profile.avatar} size="xl" isMentor />
                    <div style={{ flex: 1 }}>
                       <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <h4 style={{ fontSize: 16, fontWeight: 700 }}>{profile.name}</h4>
                          <span style={{ color: 'var(--accent)', fontSize: 12, fontWeight: 700 }}>★ 5.0</span>
                       </div>
                       <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{profile.headline || 'No headline set yet'}</p>
                    </div>
                 </div>
                 
                 <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
                    {(profile.skills || []).slice(0, 4).map((s: string) => (
                       <Badge key={s} variant="secondary" style={{ fontSize: 11 }}>{s}</Badge>
                    ))}
                    {(profile.skills || []).length > 4 && <span>+{profile.skills.length - 4}</span>}
                 </div>

                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent)' }}>₹{profile.sessionRate || 0} <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>/ session</span></div>
                    <Button variant="primary" size="sm" disabled>Request</Button>
                 </div>
              </Card>
           </section>

           <section>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Visibility</h3>
              <Card style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                 {!profile.isProfileComplete && (
                   <div style={{ display: 'flex', gap: 12, padding: 12, backgroundColor: 'rgba(59, 130, 246, 0.08)', borderRadius: 8, color: '#3b82f6' }}>
                      <Info size={16} style={{ marginTop: 2 }} />
                      <p style={{ fontSize: 12, lineHeight: 1.5, margin: 0 }}>
                        Your profile is not yet complete. Add a headline, bio, skills, session rate, and at least one social link to publish.
                      </p>
                   </div>
                 )}

                 {profile.isPublished ? (
                   <div style={{ textAlign: 'center' }}>
                      <Badge variant="success" style={{ padding: '6px 16px', marginBottom: 16 }}>LIVE ON MARKETPLACE</Badge>
                      <Button variant="ghost" style={{ width: '100%', color: '#ef4444' }} onClick={togglePublish}>
                         Unpublish Profile
                      </Button>
                   </div>
                 ) : (
                   <div style={{ textAlign: 'center' }}>
                      <Badge variant="default" style={{ padding: '6px 16px', marginBottom: 16 }}>NOT VISIBLE TO TEAMS</Badge>
                      <Button 
                        variant="primary" 
                        style={{ width: '100%' }} 
                        disabled={!profile.isProfileComplete}
                        onClick={togglePublish}
                      >
                         Publish to Marketplace
                      </Button>
                   </div>
                 )}
              </Card>
           </section>
        </div>
      </div>
    </div>
  );
}
