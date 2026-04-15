'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/lib/stores/authStore';
import { useMentorAuthStore } from '@/lib/stores/mentorAuthStore';

export function Providers({ children }: { children: React.ReactNode }) {
  const initFromStorage = useAuthStore((s) => s.initFromStorage);
  const initMentorFromStorage = useMentorAuthStore((s) => s.initFromStorage);

  useEffect(() => {
    initFromStorage();
    initMentorFromStorage();
  }, [initFromStorage, initMentorFromStorage]);

  return <>{children}</>;
}
