'use client';

import { useParams } from 'next/navigation';
import MentorMarketplace from '@/app/mentors/page';

export default function WorkspaceMentorsBrowsePage() {
  const { teamId } = useParams();
  return (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      <MentorMarketplace workspaceTeamId={teamId as string} />
    </div>
  );
}
