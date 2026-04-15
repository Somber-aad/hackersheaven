export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  avatar?: string | null;
  teamId?: string | null;
  team?: Team | null;
  role?: 'member' | 'leader';
  isMentor?: boolean;
  isOnline?: boolean;
  lastSeen?: string;
}

export interface Team {
  _id: string;
  name: string;
  hackathonName?: string;
  inviteCode: string;
  leaderId: string | User;
  members: User[];
  projectTitle?: string;
  projectTagline?: string;
  submissionStatus: 'draft' | 'submitted';
  kanbanColumns?: { id: string; label: string }[];
  createdAt: string;
}

export interface Channel {
  _id: string;
  teamId: string;
  name: string;
  type: 'chat' | 'doc';
  isPrivate: boolean;
  allowedMembers: string[];
  docContent?: string;
  description?: string;
  createdBy: string;
  createdAt: string;
}

export interface Message {
  _id: string;
  channelId: string;
  userId: User;
  content: string;
  type: 'text' | 'file' | 'system';
  fileUrl?: string;
  fileName?: string;
  fileType?: string;
  reactions: Reaction[];
  isEdited: boolean;
  createdAt: string;
}

export interface Reaction {
  emoji: string;
  users: (string | User)[];
}

export interface Task {
  _id: string;
  teamId: string;
  title: string;
  description?: string;
  status: string;
  priority: 'low' | 'medium' | 'high';
  assignee?: User | null;
  tags: string[];
  dueDate?: string;
  subtasks: Subtask[];
  order: number;
  createdBy?: User;
  createdAt: string;
}

export interface Subtask {
  title: string;
  completed: boolean;
}

export interface Submission {
  _id?: string;
  teamId: string;
  problemStatement: string;
  solutionSummary: string;
  features: Feature[];
  techStack: string[];
  demoLink: string;
  repoLink: string;
  videoLink: string;
  isPublic: boolean;
  publicSlug?: string | null;
}

export interface Feature {
  title: string;
  description: string;
}

export interface VaultEntry {
  id: string;
  label: string;
  value: string;
  createdBy?: User;
  createdAt: string;
}

export interface Mentor {
  _id: string;
  id?: string;
  name: string;
  email?: string;
  avatar?: string;
  isProfileComplete?: boolean;
  unreadCount?: number;

  headline?: string;
  bio?: string;
  skills?: string[];
  expertise?: string;
  experience?: number;

  hackathonsWon?: { name?: string; year?: number; prize?: string; position?: string }[];
  socialLinks?: { linkedin?: string; github?: string; twitter?: string; portfolio?: string };

  hourlyRate?: number;
  sessionRate?: number;
  isAvailable?: boolean;
  isPublished?: boolean;

  rating?: number;
  totalEarnings?: number;
  totalSessions?: number;
}
