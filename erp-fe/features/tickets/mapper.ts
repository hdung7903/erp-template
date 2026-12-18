import type { TicketDto } from '@/services/ticket';
import type { TimelineEvent, Ticket } from './types';

/** Converts the backend DTO into the view-model used by the tickets UI. */
export function mapDtoToTicket(dto: TicketDto): Ticket {
  return {
    id: dto.id,
    title: dto.title,
    category: dto.category,
    priority: dto.priority,
    status: dto.status,
    description: dto.description || '',
    creatorName: dto.creatorName,
    creatorAvatar: undefined,
    creatorRole: 'STAFF',
    creatorEmail: dto.creatorEmail,
    assigneeName: dto.assigneeName || undefined,
    assigneeAvatar: undefined,
    createdAt: dto.createdAt,
    accountAction: dto.accountAction || undefined,
    targetFullName: dto.targetFullName || undefined,
    targetEmail: dto.targetEmail || undefined,
    targetRole: dto.targetRole || undefined,
    targetSystemRole: dto.targetSystemRole || undefined,
    targetLevel: dto.targetLevel || undefined,
    targetUserId: dto.targetUserId || undefined,
    fileUrl: dto.fileUrl || undefined,
    fileName: dto.fileName || undefined,
    issueId: dto.issueId || undefined,
    issueKey: dto.issueKey || undefined,
    comments: (dto.comments || []).map((c) => ({
      id: c.id,
      senderName: c.senderName,
      senderAvatar: undefined,
      senderRole: 'USER',
      content: c.content,
      createdAt: c.createdAt
    })),
    timeline: (dto.timeline || []).map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description || '',
      time: t.createdAt,
      status: t.status as TimelineEvent['status']
    }))
  };
}
