import { useTeamStore } from '@/lib/stores/teamStore';
import { useAuthStore } from '@/lib/stores/authStore';

/**
 * Returns true if the current user is the leader of the currently loaded workspace team.
 * This is per-team, not based on the global user.role field.
 */
export function useIsTeamLeader(): boolean {
  const team = useTeamStore((s) => s.team);
  const user = useAuthStore((s) => s.user);
  if (!team || !user) return false;
  const leaderId = typeof team.leaderId === 'string'
    ? team.leaderId
    : (team.leaderId as any)?._id || (team.leaderId as any)?.id;
  const userId = user.id || user._id;
  return Boolean(leaderId) && Boolean(userId) && String(leaderId) === String(userId);
}
