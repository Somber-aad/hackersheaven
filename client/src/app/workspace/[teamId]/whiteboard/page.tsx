'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { Badge } from '@/components/ui';

// Tldraw needs to be dynamically imported because it isn't SSR safe
const Tldraw = dynamic(() => import('@tldraw/tldraw').then(mod => mod.Tldraw), {
  ssr: false,
  loading: () => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <p style={{ color: 'var(--text-muted)' }}>Loading Whiteboard...</p>
    </div>
  ),
});

import '@tldraw/tldraw/tldraw.css';

export default function WhiteboardPage() {
  const params = useParams();
  const teamId = params.teamId as string;

  // Derive a stable state key based on teamId
  const storeId = useMemo(() => `tldraw-hh-${teamId}`, [teamId]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', backgroundColor: 'var(--bg-base)' }}>
      {/* Top Header */}
      <div style={{ 
        height: 60, flexShrink: 0, padding: '0 24px', display: 'flex', alignItems: 'center', 
        justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h1 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>Team Whiteboard</h1>
          <Badge variant="info">Synced Locally</Badge>
        </div>
      </div>

      {/* Canvas Area */}
      <div style={{ flex: 1, position: 'relative' }}>
        <Tldraw persistenceKey={storeId} />
      </div>
      
      {/* 
        To force dark mode on Tldraw, we can pass `className="tldraw-dark"` or rely on the system preference.
        Tldraw handles `prefers-color-scheme: dark` automatically, but we can override it if needed.
      */}
      <style dangerouslySetInnerHTML={{ __html: `
        .tl-container {
          --color-panel: var(--bg-surface);
          --color-background: var(--bg-base);
        }
      `}} />
    </div>
  );
}
