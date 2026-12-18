/** View-model types of the tickets page (mapped from `TicketDto`). */
export interface Comment {
  id: string;
  senderName: string;
  senderAvatar?: string;
  senderRole: string;
  content: string;
  createdAt: string;
}

export interface TimelineEvent {
  id: string;
  title: string;
  description: string;
  time: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
}

export interface Ticket {
  id: string;
  title: string;
  category: 'HARDWARE' | 'SOFTWARE' | 'ACCESS_REQUEST' | 'ACCOUNT_REQUEST' | 'EQUIPMENT' | 'OTHER' | 'CLIENT_REQUEST';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  description: string;
  creatorName: string;
  creatorAvatar?: string;
  creatorRole: string;
  creatorEmail: string;
  assigneeName?: string;
  assigneeAvatar?: string;
  createdAt: string;
  comments: Comment[];
  timeline: TimelineEvent[];
  
  // Account request details
  accountAction?: 'CREATE' | 'LOCK';
  targetFullName?: string;
  targetEmail?: string;
  targetRole?: string;
  targetSystemRole?: string;
  targetLevel?: string;
  targetUserId?: string;
  fileUrl?: string;
  fileName?: string;
  issueId?: string;
  issueKey?: string;
}
