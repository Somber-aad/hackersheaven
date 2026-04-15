'use client';

import { useParams } from 'next/navigation';
import PublicMentorProfile from '@/app/mentors/[mentorId]/page';

// Renders the mentor profile inside the workspace layout (with sidebar)
export default function WorkspaceMentorProfilePage() {
  return <PublicMentorProfile />;
}
