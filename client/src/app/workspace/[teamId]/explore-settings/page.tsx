'use client';

import { useState, useEffect, KeyboardEvent } from 'react';
import { useAuthStore } from '@/lib/stores/authStore';
import { useTeamStore } from '@/lib/stores/teamStore';
import { getSocket } from '@/lib/socket';
import { Card, Button, Input, Badge, Avatar } from '@/components/ui';
import { X, Check } from 'lucide-react';

export default function ExploreSettingsPage() {
  const { user } = useAuthStore();
  const { team } = useTeamStore();
  const params = typeof window !== 'undefined' ? null : null;
  // Get teamId from team store (already loaded by workspace layout)
  const teamId = team?._id;
  
  const [listingId, setListingId] = useState<string | null>(null);
  const [hackathonName, setHackathonName] = useState('');
  const [hackathonDate, setHackathonDate] = useState('');
  const [description, setDescription] = useState('');
  const [skillsNeeded, setSkillsNeeded] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [spotsLeft, setSpotsLeft] = useState(3);
  const [isOpen, setIsOpen] = useState(true);
  
  const [applications, setApplications] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!teamId) return;
    fetchMyListing();

    const socket = getSocket();
    if (socket) {
      socket.on('new:application', (data) => {
        setApplications(prev => [{
          _id: Math.random().toString(),
          userId: data.applicant,
          message: data.message,
          status: 'pending',
          appliedAt: new Date().toISOString()
        }, ...prev]);
      });

      return () => {
         socket.off('new:application');
      };
    }
  }, [teamId]);

  const fetchMyListing = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/explore/listings/me${teamId ? `?teamId=${teamId}` : ''}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('hh_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.listing) {
          setListingId(data.listing._id);
          setHackathonName(data.listing.hackathonName || '');
          if (data.listing.hackathonDate) {
            setHackathonDate(new Date(data.listing.hackathonDate).toISOString().split('T')[0]);
          }
          setDescription(data.listing.description || '');
          setSkillsNeeded(data.listing.skillsNeeded || []);
          setSpotsLeft(data.listing.spotsLeft || 3);
          setIsOpen(data.listing.isOpen);
          setApplications(data.listing.applications || []);
        } else {
          // pre-fill hackathon name from team
          setHackathonName(team?.hackathonName || '');
        }
      }
    } catch (error) {
      console.error('Failed to fetch listing', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDownSkill = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && skillInput.trim()) {
      e.preventDefault();
      if (!skillsNeeded.includes(skillInput.trim())) {
        setSkillsNeeded([...skillsNeeded, skillInput.trim()]);
      }
      setSkillInput('');
    }
  };

  const removeSkill = (skill: string) => {
    setSkillsNeeded(skillsNeeded.filter(s => s !== skill));
  };

  const handleSaveListing = async () => {
    try {
      setSaving(true);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/explore/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('hh_token')}`
        },
        body: JSON.stringify({
          teamId,
          hackathonName,
          hackathonDate: hackathonDate ? new Date(hackathonDate) : null,
          description,
          skillsNeeded,
          spotsLeft,
          isOpen
        })
      });
      if (res.ok) {
        alert('Listing saved successfully!');
        fetchMyListing();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to save listing');
      }
    } catch (error) {
      alert('An error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  const updateApplication = async (appId: string, status: 'accepted' | 'rejected') => {
    if (!listingId) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/explore/listings/${listingId}/applications/${appId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('hh_token')}`
        },
        body: JSON.stringify({ status })
      });
      
      if (res.ok) {
        fetchMyListing(); // refresh to update everything (spots left, member count, etc)
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update application');
      }
    } catch (error) {
      alert('An error occurred.');
    }
  };

  if (loading) return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Loading...</div>;

  const isLeader = team && user && (
    typeof team.leaderId === 'string'
      ? team.leaderId === (user.id || user._id)
      : (team.leaderId?._id || team.leaderId?.id) === (user.id || user._id)
  );

  if (!isLeader) {
    return (
      <div style={{ padding: 40, color: 'var(--text-primary)' }}>
        <h2 style={{ fontSize: 24, fontWeight: 600, color: 'var(--danger)' }}>Access Denied</h2>
        <p style={{ marginTop: 8 }}>Only the team leader can manage the team listing.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 32, maxWidth: 800, overflowY: 'auto' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
          Team Listing
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          Manage your public team listing and review incoming applications.
        </p>
      </div>

      <Card style={{ padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: 20 }}>Team Listing Form</h2>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>Hackathon Name</label>
            <Input 
              value={hackathonName} 
              onChange={e => setHackathonName(e.target.value)} 
              placeholder="e.g. HackIndia 2025" 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>Hackathon Date (Optional)</label>
            <Input 
              type="date"
              value={hackathonDate} 
              onChange={e => setHackathonDate(e.target.value)} 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>Description</label>
            <textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              maxLength={500}
              placeholder="What are you building? Who are you looking for?"
              style={{
                width: '100%', height: 100, padding: 12,
                backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)', color: 'var(--text-primary)',
                fontFamily: 'inherit', fontSize: 14, resize: 'none'
              }}
            />
            <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'right', marginTop: 4 }}>
              {description.length}/500
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>Skills Needed</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              {skillsNeeded.map((skill, idx) => (
                <Badge key={idx} variant="primary" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {skill}
                  <X size={12} style={{ cursor: 'pointer' }} onClick={() => removeSkill(skill)} />
                </Badge>
              ))}
            </div>
            <Input 
              value={skillInput} 
              onChange={e => setSkillInput(e.target.value)} 
              onKeyDown={handleKeyDownSkill}
              placeholder="Type a skill and press Enter" 
            />
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>Spots Available</label>
              <Input 
                type="number" 
                min={1} max={9}
                value={spotsLeft.toString()} 
                onChange={e => setSpotsLeft(parseInt(e.target.value) || 1)} 
              />
            </div>
            
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>Publicly Visible</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', height: 40 }}>
                <input 
                  type="checkbox" 
                  checked={isOpen} 
                  onChange={e => setIsOpen(e.target.checked)} 
                  style={{ width: 16, height: 16 }}
                />
                <span style={{ fontSize: 14, color: 'var(--text-primary)' }}>{isOpen ? 'Yes, listing is active' : 'No, hidden'}</span>
              </label>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="primary" onClick={handleSaveListing} disabled={saving || !hackathonName.trim()}>
            {saving ? 'Saving...' : 'Save Team Listing'}
          </Button>
        </div>
      </Card>

      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 500, color: 'var(--text-primary)' }}>Applications Inbox</h2>
      </div>

      {applications.length === 0 ? (
        <Card style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>
          No applications yet.
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {applications.map(app => (
            <Card key={app._id} style={{ padding: 16, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
              <div style={{ display: 'flex', gap: 12, flex: 1 }}>
                <Avatar name={app.userId?.name || '?'} size="md" />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{app.userId?.name || 'Unknown User'}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(app.appliedAt).toLocaleDateString()}</span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{app.message || 'No message provided.'}</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'flex-start', gap: 8, flexShrink: 0 }}>
                {app.status === 'pending' ? (
                   <div style={{ display: 'flex', gap: 8 }}>
                     <Button variant="ghost" size="sm" onClick={() => updateApplication(app._id, 'rejected')} style={{ color: 'var(--danger)' }}>
                       <X size={14} style={{ marginRight: 4 }}/> Reject
                     </Button>
                     <Button variant="primary" size="sm" onClick={() => updateApplication(app._id, 'accepted')} style={{ backgroundColor: 'var(--success)' }}>
                       <Check size={14} style={{ marginRight: 4 }}/> Accept
                     </Button>
                   </div>
                ) : (
                   <Badge variant={app.status === 'accepted' ? 'success' : 'danger'}>
                     {app.status === 'accepted' ? 'Accepted' : 'Rejected'}
                   </Badge>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
