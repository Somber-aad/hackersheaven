'use client';

import AppNavbar from '@/components/AppNavbar';

export default function ExploreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppNavbar />
      {/* Spacer to push content below fixed navbar */}
      <div style={{ height: 72, flexShrink: 0 }} />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {children}
      </main>
    </div>
  );
}
