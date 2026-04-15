'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import { useTeamStore } from '@/lib/stores/teamStore';
import { useIsTeamLeader } from '@/lib/hooks/useIsTeamLeader';
import { Card, Button, Badge, Avatar, Input } from '@/components/ui';
import { Search, MapPin, Users, Target } from 'lucide-react';
import { api } from '@/lib/api';

interface TeamListing {
  _id: string;
  hackathonName: string;
  description: string;
  skillsNeeded: string[];
  spotsLeft: number;
  isOpen: boolean;
  createdAt: string;
  teamId: {
    _id: string;
    name: string;
    hackathonName: string;
    members: string[];
  };
  leaderId: {
    _id: string;
    name: string;
    avatar: string;
  };
  applications: any[];
}

export default function ExplorePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const team = useTeamStore((s) => s.team);
  const [listings, setListings] = useState<TeamListing[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchHackathon, setSearchHackathon] = useState('');
  const [searchSkill, setSearchSkill] = useState('');

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchHackathon) params.append('hackathon', searchHackathon);
      if (searchSkill) params.append('skill', searchSkill);
      params.append('page', '1');
      params.append('limit', '18');

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/explore/listings?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings);
      }
    } catch (error) {
      console.error('Failed to fetch listings', error);
    } finally {
      setLoading(false);
    }
  }, [searchHackathon, searchSkill]);

  useEffect(() => {
    if (!isLoading) {
      fetchListings();
    }
  }, [fetchListings, isLoading]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchListings();
  };

  const joinFromListing = async (listing: TeamListing) => {
    if (!isAuthenticated) {
      router.push(`/login?mode=register&joinListingId=${encodeURIComponent(listing._id)}`);
      return;
    }

    try {
      await api.post(`/explore/listings/${listing._id}/apply`, { message: '' });
      alert('Request sent! The team leader will review your application.');
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Failed to send request';
      alert(msg);
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px', width: '100%' }}>
      
      {/* Header Section */}
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <h1 style={{ fontSize: 36, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 12 }}>
          Find your team
        </h1>
        <p style={{ fontSize: 16, color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto' }}>
          Browse teams looking for talent, join with one click, and build something amazing together.
        </p>
      </div>

      {/* Search Section */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 16, marginBottom: 40, justifyContent: 'center', flexWrap: 'wrap' }}>
        <div style={{ width: '100%', maxWidth: 300 }}>
          <Input 
            icon={<MapPin size={16} />}
            placeholder="Search by Hackathon" 
            value={searchHackathon}
            onChange={(e) => setSearchHackathon(e.target.value)}
          />
        </div>
        <div style={{ width: '100%', maxWidth: 300 }}>
          <Input 
            icon={<Target size={16} />}
            placeholder="Search by Skill (e.g. React, ML)" 
            value={searchSkill}
            onChange={(e) => setSearchSkill(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary">
          <Search size={16} style={{ marginRight: 8 }} />
          Search
        </Button>
      </form>

      {/* Listings Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>Loading teams...</div>
      ) : listings.length === 0 ? (
        <div style={{ textAlign: 'center', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-lg)', padding: '64px 24px' }}>
          <Users size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: 18, fontWeight: 500, marginBottom: 8 }}>No teams found</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Try adjusting your search criteria.</p>
        </div>
      ) : (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', 
          gap: 24 
        }}>
          {listings.map(listing => {
            const isInTeam = isAuthenticated && user?.teamId;
            const canApply = isAuthenticated;
            const skills = Array.isArray(listing.skillsNeeded) ? listing.skillsNeeded : [];

            return (
              <Card key={listing._id} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                      {listing.teamId?.name || 'Unnamed Team'}
                    </h3>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={12} /> {listing.hackathonName}
                    </div>
                  </div>
                  <Badge variant={listing.spotsLeft > 0 ? "secondary" : "danger"}>
                    {listing.spotsLeft} spot{listing.spotsLeft !== 1 ? 's' : ''} left
                  </Badge>
                </div>
                
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 20, flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {listing.description}
                </p>

                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Required skills</div>
                  {skills.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>No required skills listed</div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {skills.slice(0, 4).map((skill, idx) => (
                        <Badge key={idx} variant="ghost" style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                          {skill}
                        </Badge>
                      ))}
                      {skills.length > 4 ? (
                        <Badge variant="ghost" style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                          +{skills.length - 4} more
                        </Badge>
                      ) : null}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Avatar name={listing.leaderId?.name || 'L'} size="sm" />
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{listing.leaderId?.name.split(' ')[0]} (Leader)</span>
                  </div>
                  
                  <Button 
                    variant={'primary'} 
                    size="sm"
                    disabled={(isAuthenticated && !canApply) || listing.spotsLeft === 0}
                    onClick={() => joinFromListing(listing)}
                  >
                    {!isAuthenticated ? 'Join team' : !canApply ? 'Already in team' : 'Request to Join'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
