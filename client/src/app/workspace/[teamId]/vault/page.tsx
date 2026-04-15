'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Key, Copy, Eye, EyeOff, Trash2, Plus, Shield } from 'lucide-react';
import { vault } from '@/lib/api';
import { Button, Input, Card, Skeleton } from '@/components/ui';

interface VaultEntry {
  id: string;
  label: string;
  value: string;
  createdAt: string;
}

export default function VaultPage() {
  const params = useParams();
  const teamId = params.teamId as string;
  
  const [entries, setEntries] = useState<VaultEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});
  const [revealedValues, setRevealedValues] = useState<Record<string, string>>({});
  const [revealLoading, setRevealLoading] = useState<Record<string, boolean>>({});

  const fetchVault = useCallback(async () => {
    try {
      const res = await vault.list(teamId);
      setEntries(res.data.entries || []);
    } catch (err) {
      console.error('Failed to load vault', err);
    } finally {
      setIsLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    setVisibleSecrets({});
    setRevealedValues({});
    setRevealLoading({});
    fetchVault();
  }, [fetchVault]);

  const handleAddSecret = async () => {
    if (!newLabel.trim() || !newValue.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await vault.create(teamId, { label: newLabel.trim(), value: newValue.trim() });
      if (res.data.entry) {
        setEntries(prev => [...prev, res.data.entry]);
      }
      setNewLabel('');
      setNewValue('');
    } catch (err) {
      console.error('Failed to add secret', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (entryId: string) => {
    try {
      await vault.remove(teamId, entryId);
      setEntries(prev => prev.filter(e => e.id !== entryId));
      setVisibleSecrets(prev => {
        const next = { ...prev };
        delete next[entryId];
        return next;
      });
      setRevealedValues(prev => {
        const next = { ...prev };
        delete next[entryId];
        return next;
      });
      setRevealLoading(prev => {
        const next = { ...prev };
        delete next[entryId];
        return next;
      });
    } catch (err) {
      console.error('Failed to delete secret', err);
    }
  };

  const ensureRevealed = async (entryId: string) => {
    if (revealedValues[entryId]) return revealedValues[entryId];
    if (revealLoading[entryId]) return null;

    setRevealLoading(prev => ({ ...prev, [entryId]: true }));
    try {
      const res = await vault.reveal(teamId, entryId);
      const value = res?.data?.value;
      if (typeof value === 'string') {
        setRevealedValues(prev => ({ ...prev, [entryId]: value }));
        return value;
      }
      return null;
    } catch (err) {
      console.error('Failed to reveal secret', err);
      return null;
    } finally {
      setRevealLoading(prev => ({ ...prev, [entryId]: false }));
    }
  };

  const toggleVisibility = async (entryId: string) => {
    const nextVisible = !visibleSecrets[entryId];
    setVisibleSecrets(prev => ({ ...prev, [entryId]: nextVisible }));

    if (nextVisible) {
      await ensureRevealed(entryId);
    }
  };

  const copyToClipboard = async (entryId: string) => {
    const value = revealedValues[entryId] ?? (await ensureRevealed(entryId));
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch (err) {
      console.error('Failed to copy secret', err);
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: 48, maxWidth: 800, margin: '0 auto', width: '100%' }}>
        <Skeleton width={180} height={28} style={{ marginBottom: 12 }} />
        <Skeleton width={320} height={16} style={{ marginBottom: 48 }} />
        <Skeleton width="100%" height={80} style={{ marginBottom: 24, borderRadius: 'var(--radius-lg)' }} />
        <Skeleton width="100%" height={80} style={{ borderRadius: 'var(--radius-lg)' }} />
      </div>
    );
  }

  return (
    <div style={{ padding: '48px', maxWidth: 840, margin: '0 auto', width: '100%', height: '100%', overflowY: 'auto' }}>
      
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <div style={{ 
            width: 40, height: 40, borderRadius: 'var(--radius-md)', 
            backgroundColor: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center' 
          }}>
            <Shield size={20} style={{ color: 'var(--accent)' }} />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Team Vault
          </h1>
        </div>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, paddingLeft: 52 }}>
          Securely share environment variables, API keys, and credentials with your entire hackathon team.
        </p>
      </div>

      {/* Add Secret Form */}
      <Card style={{ padding: '24px', marginBottom: 40 }}>
        <h3 style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 16 }}>
          Add New Secret
        </h3>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <Input 
              placeholder="e.g. OPENAI_API_KEY" 
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
            />
          </div>
          <div style={{ flex: 2 }}>
            <Input 
              type="password"
              placeholder="sk-..." 
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13 }}
            />
          </div>
          <Button 
            variant="primary" 
            onClick={handleAddSecret} 
            disabled={!newLabel.trim() || !newValue.trim() || isSubmitting}
            style={{ width: 120 }}
          >
            {isSubmitting ? 'Adding...' : <><Plus size={16} style={{ marginRight: 6 }}/> Add</>}
          </Button>
        </div>
      </Card>

      {/* Secrets List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {entries.length === 0 ? (
          <div style={{ 
            padding: 48, textAlign: 'center', backgroundColor: 'var(--bg-surface)', 
            border: '1px dashed var(--border-subtle)', borderRadius: 'var(--radius-lg)' 
          }}>
            <Key size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>
              Your vault is empty
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Add your first secret above to securely share it with the team.
            </p>
          </div>
        ) : (
          entries.map(entry => (
            <div key={entry.id} style={{ 
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)', padding: '16px 20px', transition: 'border-color 150ms ease'
            }}>
              
              <div style={{ flex: 1, minWidth: 0, marginRight: 24 }}>
                <div style={{ 
                  fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', 
                  fontFamily: "'JetBrains Mono', monospace", marginBottom: 6 
                }}>
                  {entry.label}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ 
                    fontSize: 13, color: visibleSecrets[entry.id] ? 'var(--text-secondary)' : 'var(--text-muted)',
                    fontFamily: "'JetBrains Mono', monospace", letterSpacing: visibleSecrets[entry.id] ? 'normal' : '0.1em'
                  }}>
                    {visibleSecrets[entry.id] ? (revealedValues[entry.id] ?? entry.value) : '••••••••••••••••••••'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <Button 
                  variant="ghost" size="sm" iconOnly 
                  onClick={() => toggleVisibility(entry.id)}
                  title={visibleSecrets[entry.id] ? "Hide value" : "Reveal value"}
                >
                  {visibleSecrets[entry.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                </Button>
                <Button 
                  variant="ghost" size="sm" iconOnly 
                  onClick={() => copyToClipboard(entry.id)}
                  title="Copy to clipboard"
                >
                  <Copy size={16} />
                </Button>
                <div style={{ width: 1, height: 20, backgroundColor: 'var(--border-subtle)', margin: '0 4px' }} />
                <Button 
                  variant="ghost" size="sm" iconOnly 
                  onClick={() => handleRemove(entry.id)}
                  title="Delete secret"
                  style={{ color: 'var(--danger)' }}
                >
                  <Trash2 size={16} />
                </Button>
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
}
